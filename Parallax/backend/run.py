import uvicorn

if __name__ == "__main__":
    print("🚀 Starting APTLY Backend Server on http://127.0.0.1:5000 ...")
    uvicorn.run("app.main:app", host="127.0.0.1", port=5000, reload=True)
