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
from emergentintegrations.llm.openai.image_generation import OpenAIImageGeneration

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

class DecodeRequest(BaseModel):
    content_id: Optional[str] = None
    raw_data: Optional[str] = None  # base64 data for direct decode
    content_type: Optional[str] = None
    filename: Optional[str] = None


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
        img_gen = OpenAIImageGeneration(api_key=EMERGENT_KEY)
        image_bytes_list = await img_gen.generate_images(
            prompt=req.prompt,
            model="gpt-image-1",
            number_of_images=1,
            quality="low"
        )

        saved_items = []
        for i, img_bytes in enumerate(image_bytes_list):
            img_b64 = base64.b64encode(img_bytes).decode()
            item = ContentItem(
                name=f"AI Image: {req.prompt[:50]}",
                content_type="image",
                mime_type="image/png",
                source="ai-generated",
                prompt=req.prompt,
                data=img_b64,
                file_size=len(img_bytes),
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
                "data": img_b64
            })

        return {
            "message": "Image generated successfully",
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


# --- AI Decoder ---
@api_router.post("/decode")
async def decode_content(req: DecodeRequest):
    if not EMERGENT_KEY:
        raise HTTPException(status_code=500, detail="AI key not configured")

    raw_b64 = None
    content_type = req.content_type or "unknown"
    filename = req.filename or "unknown"
    file_size = 0

    if req.content_id:
        item = await db.content_items.find_one({"id": req.content_id}, {"_id": 0})
        if not item:
            raise HTTPException(status_code=404, detail="Content not found")
        raw_b64 = item.get("data", "")
        content_type = item.get("content_type", "unknown")
        filename = item.get("name", "unknown")
        file_size = item.get("file_size", 0)
    elif req.raw_data:
        raw_b64 = req.raw_data
        try:
            file_size = len(base64.b64decode(raw_b64))
        except Exception:
            file_size = len(raw_b64)

    if not raw_b64:
        raise HTTPException(status_code=400, detail="No content to decode")

    # Analyze the binary structure
    try:
        raw_bytes = base64.b64decode(raw_b64)
    except Exception:
        raw_bytes = b""

    # Extract header bytes signature
    header_hex = raw_bytes[:64].hex() if len(raw_bytes) >= 64 else raw_bytes.hex()
    tail_hex = raw_bytes[-32:].hex() if len(raw_bytes) >= 32 else ""

    # Check for known signatures
    signatures = []
    if raw_bytes[:4] == b'\x89PNG':
        signatures.append("PNG image header detected")
    elif raw_bytes[:3] == b'\xff\xd8\xff':
        signatures.append("JPEG image header detected")
    elif raw_bytes[:4] == b'RIFF':
        signatures.append("RIFF container (WAV/AVI)")
    elif raw_bytes[:4] == b'\x00\x00\x00\x18' or raw_bytes[:4] == b'\x00\x00\x00\x1c':
        signatures.append("MP4/MOV container detected")
    elif raw_bytes[:3] == b'ID3':
        signatures.append("MP3 with ID3 tag detected")
    elif raw_bytes[:2] == b'PK':
        signatures.append("ZIP/DOCX/XLSX archive detected")
    elif raw_bytes[:4] == b'%PDF':
        signatures.append("PDF document detected")

    # Check for embedded strings
    embedded_strings = []
    try:
        text_scan = raw_bytes.decode('ascii', errors='ignore')
        import re
        urls = re.findall(r'https?://[^\s<>"\']+', text_scan)
        if urls:
            embedded_strings.extend([f"URL: {u[:100]}" for u in urls[:5]])
        emails = re.findall(r'[\w.+-]+@[\w-]+\.[\w.]+', text_scan)
        if emails:
            embedded_strings.extend([f"Email: {e}" for e in emails[:3]])
        # Check for software identifiers
        sw_patterns = re.findall(r'(?:Adobe|Photoshop|GIMP|Stable Diffusion|DALL-E|Midjourney|ComfyUI|ffmpeg|OpenAI|GPT|Sora|AIVA|Mubert)[^\x00]*', text_scan)
        if sw_patterns:
            embedded_strings.extend([f"Software: {s[:80]}" for s in sw_patterns[:5]])
    except Exception:
        pass

    # Use GPT-5.2 to do deep analysis
    try:
        session_id = str(uuid.uuid4())
        chat = LlmChat(
            api_key=EMERGENT_KEY,
            session_id=session_id,
            system_message="""You are an AI content forensics decoder. You analyze AI-generated files to reveal hidden data, embedded programs, metadata signatures, steganographic patterns, and concealed information inside AI-generated content.

When given file analysis data, produce a structured decode report with these sections:
1. FILE IDENTITY - What the file truly is, format details
2. AI ORIGIN - Which AI model/program likely created this content, confidence level
3. HIDDEN DATA - Any embedded metadata, hidden strings, steganographic patterns found
4. EMBEDDED PROGRAMS - Any executable code, scripts, or program references hidden in the file
5. METADATA SIGNATURES - Creator software, timestamps, generation parameters found
6. ANOMALIES - Unusual byte patterns, suspicious sections, potential payloads
7. DECODED SECRETS - Summary of all hidden/decoded information

Be specific, technical, and thorough. Use hex references. If you find nothing hidden, explain what you checked."""
        )
        chat = chat.with_model("openai", "gpt-5.2")

        analysis_prompt = f"""Decode and analyze this AI-generated file:

FILE: {filename}
TYPE: {content_type}
SIZE: {file_size} bytes
HEADER (hex): {header_hex[:128]}
TAIL (hex): {tail_hex[:64]}
SIGNATURES: {'; '.join(signatures) if signatures else 'None detected'}
EMBEDDED STRINGS: {'; '.join(embedded_strings) if embedded_strings else 'None found'}

Perform deep forensic analysis. Identify the AI program that created this, any hidden data or programs embedded within, and decode all concealed information."""

        msg = UserMessage(text=analysis_prompt)
        decode_text = await chat.send_message(msg)

        # Save decode result
        decode_item = ContentItem(
            name=f"Decode: {filename[:40]}",
            content_type="text",
            mime_type="text/plain",
            source="decoded",
            prompt=f"Decoded from: {filename}",
            data=base64.b64encode(decode_text.encode()).decode(),
            file_size=len(decode_text.encode()),
            tags=["decoded", "forensics", content_type]
        )
        doc = decode_item.model_dump()
        await db.content_items.insert_one(doc)
        doc.pop("_id", None)

        return {
            "decode_report": decode_text,
            "item_id": doc["id"],
            "signatures": signatures,
            "embedded_strings": embedded_strings,
            "file_info": {
                "name": filename,
                "type": content_type,
                "size": file_size,
                "header_hex": header_hex[:64]
            }
        }
    except Exception as e:
        logger.error(f"Decode error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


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
