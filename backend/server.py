from fastapi import FastAPI, APIRouter, UploadFile, File, Form, HTTPException, Query
from fastapi.responses import Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import base64
import uuid
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
from datetime import datetime, timezone
from emergentintegrations.llm.openai import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# --- Models ---
class ContentItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    content_type: str  # image, audio, video, text
    mime_type: str
    source: str  # uploaded, ai-generated, research
    prompt: Optional[str] = None
    data: Optional[str] = None  # base64 data
    thumbnail: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    file_size: int = 0
    tags: List[str] = []

class ImageGenRequest(BaseModel):
    prompt: str

class ResearchRequest(BaseModel):
    query: str

class SearchRequest(BaseModel):
    query: str


# --- Content CRUD ---
@api_router.get("/content")
async def list_content(content_type: Optional[str] = Query(None)):
    query = {}
    if content_type and content_type != "all":
        query["content_type"] = content_type
    items = await db.content_items.find(query, {"_id": 0, "data": 0}).sort("created_at", -1).to_list(200)
    return {"items": items}


@api_router.get("/content/{item_id}")
async def get_content(item_id: str):
    item = await db.content_items.find_one({"id": item_id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Content not found")
    return item


@api_router.delete("/content/{item_id}")
async def delete_content(item_id: str):
    result = await db.content_items.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Content not found")
    return {"message": "Deleted"}


@api_router.get("/content/{item_id}/download")
async def download_content(item_id: str):
    item = await db.content_items.find_one({"id": item_id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Content not found")
    if not item.get("data"):
        raise HTTPException(status_code=404, detail="No file data")
    raw = base64.b64decode(item["data"])
    ext_map = {
        "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp",
        "audio/mpeg": ".mp3", "audio/wav": ".wav", "audio/ogg": ".ogg",
        "video/mp4": ".mp4", "video/webm": ".webm",
        "text/plain": ".txt"
    }
    ext = ext_map.get(item.get("mime_type", ""), ".bin")
    filename = f"{item.get('name', 'download')}{ext}"
    return Response(
        content=raw,
        media_type=item.get("mime_type", "application/octet-stream"),
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@api_router.post("/content/upload")
async def upload_content(
    file: UploadFile = File(...),
    name: Optional[str] = Form(None),
    tags: Optional[str] = Form("")
):
    file_data = await file.read()
    if len(file_data) > 10 * 1024 * 1024:  # 10MB limit
        raise HTTPException(status_code=413, detail="File too large (max 10MB)")

    b64 = base64.b64encode(file_data).decode()
    mime = file.content_type or "application/octet-stream"

    if mime.startswith("image"):
        ctype = "image"
    elif mime.startswith("audio"):
        ctype = "audio"
    elif mime.startswith("video"):
        ctype = "video"
    else:
        ctype = "text"

    tag_list = [t.strip() for t in tags.split(",") if t.strip()] if tags else []

    item = ContentItem(
        name=name or file.filename or "Untitled",
        content_type=ctype,
        mime_type=mime,
        source="uploaded",
        data=b64,
        file_size=len(file_data),
        tags=tag_list
    )

    doc = item.model_dump()
    await db.content_items.insert_one(doc)
    doc.pop("_id", None)
    doc.pop("data", None)
    return doc


# --- AI Generation ---
@api_router.post("/generate/image")
async def generate_image(req: ImageGenRequest):
    if not EMERGENT_KEY:
        raise HTTPException(status_code=500, detail="AI key not configured")
    try:
        session_id = str(uuid.uuid4())
        chat = LlmChat(
            api_key=EMERGENT_KEY,
            session_id=session_id,
            system_message="You are an image generation assistant. Generate images based on user descriptions."
        )
        chat = chat.with_model("openai", "gpt-image-1")

        msg = UserMessage(text=req.prompt)
        text_response, images = await chat.send_message_multimodal_response(msg)

        saved_items = []
        for i, img in enumerate(images):
            img_data = img.get("data", "")
            item = ContentItem(
                name=f"AI Image: {req.prompt[:50]}",
                content_type="image",
                mime_type=img.get("mime_type", "image/png"),
                source="ai-generated",
                prompt=req.prompt,
                data=img_data,
                file_size=len(base64.b64decode(img_data)) if img_data else 0,
                tags=["ai-generated", "image"]
            )
            doc = item.model_dump()
            await db.content_items.insert_one(doc)
            doc.pop("_id", None)
            saved_items.append({
                "id": doc["id"],
                "name": doc["name"],
                "content_type": doc["content_type"],
                "mime_type": doc["mime_type"],
                "source": doc["source"],
                "prompt": doc["prompt"],
                "created_at": doc["created_at"],
                "file_size": doc["file_size"],
                "tags": doc["tags"],
                "data": doc.get("data", "")
            })

        return {
            "message": text_response or "Image generated successfully",
            "items": saved_items
        }
    except Exception as e:
        logger.error(f"Image generation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.post("/generate/research")
async def generate_research(req: ResearchRequest):
    if not EMERGENT_KEY:
        raise HTTPException(status_code=500, detail="AI key not configured")
    try:
        session_id = str(uuid.uuid4())
        chat = LlmChat(
            api_key=EMERGENT_KEY,
            session_id=session_id,
            system_message="You are an AI research assistant. When the user asks about AI tools, software, or products, provide comprehensive and structured information. Include names, descriptions, features, use cases, and links where applicable. Format your response clearly with sections and bullet points."
        )
        chat = chat.with_model("openai", "gpt-5.2")

        msg = UserMessage(text=f"Research the following topic related to AI software and tools: {req.query}")
        response = await chat.send_message(msg)

        item = ContentItem(
            name=f"Research: {req.query[:50]}",
            content_type="text",
            mime_type="text/plain",
            source="research",
            prompt=req.query,
            data=base64.b64encode(response.encode()).decode(),
            file_size=len(response.encode()),
            tags=["research", "ai-tools"]
        )
        doc = item.model_dump()
        await db.content_items.insert_one(doc)
        doc.pop("_id", None)

        return {
            "text": response,
            "item_id": doc["id"],
            "query": req.query
        }
    except Exception as e:
        logger.error(f"Research error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/research/search")
async def search_ai_tools(query: str = Query(...)):
    if not EMERGENT_KEY:
        raise HTTPException(status_code=500, detail="AI key not configured")
    try:
        session_id = str(uuid.uuid4())
        chat = LlmChat(
            api_key=EMERGENT_KEY,
            session_id=session_id,
            system_message="""You are an AI software directory assistant. When asked to search for AI tools, return a JSON array of AI tools/programs. Each tool should have: name, description, category (image/audio/video/text/multi), url (official website), and features (list of strings). Return ONLY valid JSON array, no other text."""
        )
        chat = chat.with_model("openai", "gpt-5.2")

        msg = UserMessage(text=f"Search for AI tools and software related to: {query}. Return a JSON array of 5-8 relevant AI tools.")
        response = await chat.send_message(msg)

        import json
        try:
            cleaned = response.strip()
            if cleaned.startswith("```"):
                cleaned = cleaned.split("\n", 1)[1] if "\n" in cleaned else cleaned[3:]
                cleaned = cleaned.rsplit("```", 1)[0]
            tools = json.loads(cleaned)
        except json.JSONDecodeError:
            tools = [{"name": "AI Search Results", "description": response, "category": "text", "url": "", "features": []}]

        return {"query": query, "tools": tools}
    except Exception as e:
        logger.error(f"Search error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/")
async def root():
    return {"message": "AI Content Platform API"}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
