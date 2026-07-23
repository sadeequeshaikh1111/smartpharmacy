# SmartPharmacy Architecture

Application Type

Desktop-first Pharmacy Management System.

Technology

Frontend
- React
- Vite
- Tabler UI

Backend
- FastAPI
- SQLAlchemy

Database
- PostgreSQL

Authentication
- JWT

Architecture

React

↓

REST APIs

↓

FastAPI

↓

Service Layer

↓

SQLAlchemy ORM

↓

PostgreSQL

Each module follows

Model
Schema
Service
Router
Frontend

Business logic must stay inside services.

Database models should never contain business logic.

Frontend communicates only through API services.
