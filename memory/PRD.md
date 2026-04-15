# AI Content Platform - PRD

## Original Problem Statement
Create a program that shows AI generated content and softwares, showing programs in AI products (music, images, videos), import and export AI generated programs, launch programs in AI products, and include internet research to find and launch AI products/software.

## Architecture
- **Frontend**: React + Tailwind + Shadcn UI (Swiss/High-Contrast dark theme)
- **Backend**: FastAPI + MongoDB
- **AI**: OpenAI GPT Image 1 (image gen), GPT-5.2 (text/research) via Emergent LLM Key

## User Personas
- Content creators wanting to generate and organize AI content
- Researchers exploring AI tools and software landscape
- Users wanting to import/export AI-generated files

## Core Requirements
- Gallery view of all AI content (images, audio, video, text)
- AI image generation (GPT Image 1)
- AI research/text generation (GPT-5.2)
- File import (upload) and export (download)
- Content viewer (image, audio, video, text)
- AI tool search and discovery with launch capabilities

## What's Been Implemented (April 15, 2026)
- Full gallery with filtering (all/image/audio/video/text)
- Import (file upload up to 10MB)
- Export/download from content viewer
- AI image generation using OpenAIImageGeneration
- AI research using GPT-5.2 LlmChat
- AI tool search and discovery
- Content viewer modal with delete
- Responsive sidebar + mobile nav
- Swiss/High-Contrast dark theme

## Prioritized Backlog
### P0 - Done
- All core features implemented

### P1 - Next
- ElevenLabs music generation
- Sora 2 video generation
- Gemini Nano Banana image generation

### P2 - Future
- Claude Sonnet 4.5 integration
- User authentication
- Content sharing/collaboration
- Batch operations

## Update: AI Decoder Feature (April 15, 2026)
- Added AI Decoder tab in sidebar navigation
- Decoder page: content list (left) + decode output panel (right)
- Decode button in Content Viewer modal for inline decoding
- Backend POST /api/decode analyzes binary structure, extracts signatures, embedded strings, hex headers
- GPT-5.2 produces forensic decode report with: FILE IDENTITY, AI ORIGIN, HIDDEN DATA, EMBEDDED PROGRAMS, METADATA SIGNATURES, ANOMALIES, DECODED SECRETS
- Supports both gallery content decoding and direct file upload decoding
- Decode results saved to gallery as text content
