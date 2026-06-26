#!/bin/bash
cd "/Users/applevalley/Desktop/PROJECTS/Property Managment system/backend"
source venv/bin/activate
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
