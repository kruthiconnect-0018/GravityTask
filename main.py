from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import sqlite3
from parser import parse_input_stream

app = FastAPI(title="Anti-Gravity Core Engine")

# Fix CORS to handle browser requests cleanly across ports
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_FILE = "gravity.db"

def init_db():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            entry_type TEXT NOT NULL,
            title TEXT NOT NULL,
            content TEXT,
            scheduled_time TEXT,
            priority TEXT DEFAULT 'Medium'
        )
    ''')
    conn.commit()
    conn.close()

init_db()

class EntryRequest(BaseModel):
    input_text: str

@app.get("/api/entries")
async def get_entries():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("SELECT id, entry_type, title, content, scheduled_time, priority FROM entries ORDER BY id DESC")
    rows = cursor.fetchall()
    conn.close()
    
    return {
        "status": "success",
        "data": [
            {
                "id": r[0], 
                "entry_type": r[1], 
                "title": r[2], 
                "content": r[3] if r[3] else "No supplementary log metadata.", 
                "scheduled_time": r[4],
                "priority": r[5] if r[5] else "Medium"
            } for r in rows
        ]
    }

@app.post("/api/entries")
async def create_entry(request: EntryRequest):
    parsed_data = parse_input_stream(request.input_text)
    
    # Priority matrix checker
    priority = "High" if any(x in request.input_text.lower() for x in ["urgent", "debug", "critical", "now", "fix"]) else "Medium"
    
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO entries (entry_type, title, content, scheduled_time, priority)
        VALUES (?, ?, ?, ?, ?)
    ''', (parsed_data["entry_type"], parsed_data["title"], parsed_data["content"], parsed_data["scheduled_time"], priority))
    conn.commit()
    conn.close()
    
    return {"status": "success"}

@app.delete("/api/entries/{entry_id}")
async def delete_entry(entry_id: int):
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM entries WHERE id = ?", (entry_id,))
    conn.commit()
    conn.close()
    return {"status": "success"}

# Dynamic Telemetry endpoint reflecting actual database storage sizes
@app.get("/api/telemetry")
async def get_telemetry():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    
    cursor.execute("SELECT COUNT(*) FROM entries")
    total_assets = cursor.fetchone()[0]
    
    cursor.execute("SELECT COUNT(*) FROM entries WHERE priority = 'High'")
    high_priority = cursor.fetchone()[0]
    
    conn.close()
    
    import os
    db_size_kb = 0.0
    if os.path.exists(DB_FILE):
        db_size_kb = round(os.path.getsize(DB_FILE) / 1024, 2)

    return {
        "db_size": f"{db_size_kb} KB",
        "total_assets": total_assets,
        "high_priority": high_priority
    }

@app.post("/api/entries/clear")
async def clear_entries():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM entries")
    conn.commit()
    conn.close()
    return {"status": "success"}