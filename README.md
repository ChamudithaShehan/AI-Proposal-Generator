# ProposalAI — AI-Powered Business Proposal Generator

A lightweight, modern AI-powered system that automatically generates professional business proposals from plain-language project descriptions.

## Features

- 🧠 **AI Analysis** — Extracts project type, industry, modules, tech stack, timeline, and budget from your description
- 📋 **9 Enterprise Templates** — ERP, POS, CRM, Mobile App, Web App, Inventory, AI Solution, Academic, Software Quotation
- 💬 **Intelligent Follow-Up Q&A** — Context-aware questions for missing details
- ⚡ **Real-Time Streaming** — Watch your proposal sections generate live
- 📄 **DOCX Export** — Professionally formatted with cover page, headers, tables, and signature block
- 🖨️ **PDF Export** — Via browser print dialog
- ⚙️ **Rule Engine** — JSON-configurable template selection rules
- 🌙 **Dark/Light Mode** — Beautiful UI with glassmorphism design

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure your API key

Copy `.env.example` to `.env.local` and add your Gemini API key:

```bash
cp .env.example .env.local
```

Get a free Gemini API key at: https://aistudio.google.com/app/apikey

Or set it in the app's **Settings** page after starting.

### 3. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Usage

1. **Go to Generator** → Enter your project description
2. **AI Analyzes** → Reviews extracted project data
3. **Answer Follow-Ups** → Fill optional context questions
4. **Select Template** → AI recommends the best template
5. **Watch Generation** → Real-time proposal writing
6. **Download** → Export as DOCX or print as PDF

## Project Structure

```
ai_project_proposal_generator/
├── app/                    # Next.js App Router pages
│   ├── page.tsx            # Landing page
│   ├── generator/          # 4-step proposal wizard
│   ├── templates/          # Template browser
│   ├── history/            # Generated proposals
│   ├── settings/           # API keys & preferences
│   └── api/                # Route Handlers (backend)
├── lib/
│   ├── ai/                 # Gemini AI engine + prompts
│   ├── engine/             # Rule engine + template selector
│   ├── documents/          # DOCX + PDF generators
│   ├── storage/            # File-based storage
│   └── types/              # TypeScript interfaces
├── data/                   # File-based data storage
│   ├── templates/          # Template metadata
│   ├── rules/              # JSON rule files
│   ├── generated/          # Saved proposals
│   └── exports/            # DOCX/PDF exports
└── .env.local              # API keys (create from .env.example)
```

## Customizing Rules

Edit `data/rules/template-rules.json` to add or modify template selection rules:

```json
{
  "id": "my-rule",
  "name": "Custom Rule",
  "priority": 1,
  "conditions": [
    { "field": "project_type", "operator": "contains", "value": "ERP" }
  ],
  "logic": "OR",
  "actions": [
    { "type": "set_template", "payload": "erp_proposal" }
  ]
}
```

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, Tailwind CSS 4
- **Backend**: Next.js Route Handlers (API routes)
- **AI**: Google Gemini 2.0 Flash API
- **DOCX**: `docx` npm package
- **Storage**: File-based (JSON files in `/data`)
