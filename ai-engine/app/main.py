from fastapi import FastAPI

app = FastAPI(
    title="BrandSynth AI Engine",
    description="Multi-agent brand identity generation service",
    version="0.1.0"
)

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "brandsynth-ai-engine"
    }