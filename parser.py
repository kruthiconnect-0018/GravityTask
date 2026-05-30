from datetime import datetime
import re

def parse_input_stream(text: str):
    cleaned_text = text.strip()
    
    # 1. Check if it's a Journal Command (Case-insensitive)
    # Target exact prefix "/journal " (with trailing space)
    if cleaned_text.lower().startswith("/journal "):
        journal_content = cleaned_text[9:].strip()
        if not journal_content:
            journal_content = "Empty journal log entry"
            
        return {
            "entry_type": "journal",
            "title": journal_content,
            "content": "Logged to workspace journal stream",
            "scheduled_time": None,
            "priority": "Normal"
        }
    # Fallback support for just "/journal"
    elif cleaned_text.lower() == "/journal":
        return {
            "entry_type": "journal",
            "title": "Empty journal log entry",
            "content": "Logged to workspace journal stream",
            "scheduled_time": None,
            "priority": "Normal"
        }
        
    # 2. Otherwise, treat it as a Task
    # Priority extraction: check if emphasis tags match (case-insensitive)
    priority = "Normal"
    lower_text = cleaned_text.lower()
    if "urgent" in lower_text or "critical" in lower_text or "debug" in lower_text:
        priority = "High"
        
    # Temporal Time Extraction
    time_match = re.search(r"by\s+(\d{1,2}):?(\d{2})?\s*(AM|PM)", cleaned_text, re.IGNORECASE)
    scheduled_time_str = None
    task_title = cleaned_text
    
    if time_match:
        time_str = time_match.group(0)
        # Strip the temporal phrase out of the visible card title text
        task_title = cleaned_text.replace(time_str, "").strip()
        
        hour = int(time_match.group(1))
        minute = int(time_match.group(2)) if time_match.group(2) else 0
        period = time_match.group(3).upper()
        
        if period == "PM" and hour < 12: hour += 12
        if period == "AM" and hour == 12: hour = 0
        
        today = datetime.today()
        try:
            scheduled_time_str = datetime(today.year, today.month, today.day, hour, minute).isoformat()
        except Exception:
            scheduled_time_str = None

    return {
        "entry_type": "task",
        "title": task_title or "Unnamed Task",
        "content": "Active workspace pipeline task",
        "scheduled_time": scheduled_time_str,
        "priority": priority
    }