import os
import sys
import uvicorn

if __name__ == "__main__":
    # Ensure backend directory is in python search path
    current_dir = os.path.dirname(os.path.abspath(__file__))
    sys.path.insert(0, current_dir)

    port = int(os.getenv("PORT", "8000"))
    env = os.getenv("ENVIRONMENT", "development").lower()
    reload_enabled = os.getenv("UVICORN_RELOAD", "true" if env != "production" else "false").lower() == "true"

    print("=" * 60)
    print(f" UrbanFlow AI - Backend API Server Starting ({env})")
    print(f" Port: {port} | Reload: {reload_enabled}")
    print(f" Docs URL: http://localhost:{port}/docs")
    print(f" API Base: http://localhost:{port}/api")
    print("=" * 60)

    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=reload_enabled)
