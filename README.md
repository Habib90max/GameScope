# GameScope — Video Game Market Intelligence

An interactive data science application for exploring historical video game sales, analyzing market trends, predicting global sales, and answering gaming-industry questions using an AI-powered knowledge assistant.

## Project Overview

GameScope transforms historical video game sales data into meaningful insights through an interactive dashboard, machine learning, and Retrieval-Augmented Generation (RAG).

The application allows users to:
- Explore video game sales across different platforms, genres, publishers, and years.
- Analyze global and regional sales trends.
- Search and filter game records.
- Estimate global sales using a Random Forest Regressor.
- Ask gaming-industry questions through an AI-powered assistant with source references.

## Features

### 1. Interactive Dashboard
- Key performance indicators (KPIs).
- Interactive sales visualizations.
- Genre, platform, and publisher comparisons.
- Historical sales trends.
- Regional sales analysis.

### 2. Explore Data
- Searchable game records.
- Genre, platform, and year filters.
- Sorting and pagination.

### 3. Machine Learning
- Random Forest Regressor.
- Global sales prediction.
- Model evaluation using MAE, RMSE, and R².
- Prediction results with limitation notices.

### 4. AI Knowledge Assistant
- Retrieval-Augmented Generation (RAG).
- FAISS vector database.
- Sentence Transformer embeddings.
- Google Gemini API.
- Answers grounded in retrieved documents and dataset analytics.
- Source references for responses.

## Technologies Used

| Category | Technologies |
|---|---|
| Programming | Python, JavaScript |
| Data Analysis | Pandas, NumPy |
| Visualization | Matplotlib, Seaborn, Recharts |
| Machine Learning | Scikit-learn |
| Backend | FastAPI |
| Frontend | React, Vite |
| AI / RAG | LangChain, FAISS, Sentence Transformers, Gemini |
| Database | FAISS Vector Store |
| Containerization | Docker, Docker Compose |
| Version Control | Git, GitHub |

## Dataset

**Video Game Sales with Ratings**

The project uses the Video Game Sales dataset containing historical information about video game titles, platforms, release years, genres, publishers, and regional/global sales.

The dataset includes:
- Name
- Platform
- Year of Release
- Genre
- Publisher
- North American Sales
- European Sales
- Japanese Sales
- Other Regional Sales
- Global Sales

The cleaned dataset is used for exploratory analysis, dashboard visualizations, and machine learning.

## Machine Learning Results

A Random Forest Regressor was trained to estimate global video game sales.

| Metric | Baseline | Tuned Random Forest |
|---|---:|---:|
| MAE | 0.6106 | 0.5204 |
| RMSE | 2.0321 | 1.9129 |
| R² | -0.0004 | 0.1135 |

The tuned Random Forest performed better than the baseline. However, its relatively low R² indicates limited predictive power. Predictions should be treated as estimates based on historical patterns, not guaranteed outcomes.

## Project Structure

```text
GameScope/
│
├── Backend/
│   ├── main.py
│   ├── rag.py
│   ├── Dockerfile
│   └── Knowledge_Base/
│
├── Frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   └── App.css
│   ├── Dockerfile
│   └── package.json
│
├── Dataset/
│   └── cleaned_video_game_sales.csv
│
├── Models/
│   └── random_forest_model.pkl
│
├── Notebooks/
├── docker-compose.yml
├── requirements.txt
├── .env.example
└── README.md
```

## Running the Project with Docker

### Prerequisites
- Docker Desktop
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Habib90max/GameScope
cd GameScope
```

### 2. Configure environment variables

Create a `.env` file in the project root:

```env
GEMINI_API_KEY=your_gemini_api_key
```

### 3. Start the application

```bash
docker compose up --build -d
```

### 4. Access the application

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000 |
| API Documentation | http://localhost:8000/docs |
| Health Check | http://localhost:8000/health |

### 5. Stop the application

```bash
docker compose down
```

**Note:** The trained model and knowledge-base documents must be available locally for the backend Docker build. The `.env` file should never be committed to GitHub. Follow the project's artifact setup instructions when cloning the repository.

## Backend API

The FastAPI backend provides endpoints for:

- Dataset summaries
- Sales analytics
- Top games and publishers
- Filtered game records
- Machine learning predictions
- AI assistant questions

Interactive API documentation is available at `/docs`.

## Project Limitations

- The dataset represents historical sales and may not reflect current gaming-market conditions.
- Machine learning predictions have limited accuracy.
- Historical sales do not guarantee future commercial performance.
- RAG responses depend on the quality and coverage of retrieved documents.

## Author

**Habib**

Introduction to Data Science — Semester Project

**GameScope | Video Game Market Intelligence**

---

*Developed using Python, React, FastAPI, Scikit-learn, and Docker.*