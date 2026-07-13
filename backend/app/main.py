from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.auth.routes import router as auth_router
from app.api.usermgt.routes import router as user_router
from app.api.medicinemaster.routes import router as medicine_master_router
from app.api.suppliermgt.routes import router as supplier_router
# ...

app = FastAPI()
app.include_router(supplier_router)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(user_router)
app.include_router(auth_router, prefix="/auth", tags=["auth"])
app.include_router(medicine_master_router)
