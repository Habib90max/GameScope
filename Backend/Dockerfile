
FROM python:3.12-slim

WORKDIR /app

ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1
ENV ENABLE_KNOWLEDGE_BASE=false

COPY requirements.txt .

RUN pip install --no-cache-dir --upgrade pip

# Install CPU-only PyTorch
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu

# Install remaining dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Install Google Drive downloader
RUN pip install --no-cache-dir gdown

# Download trained ML model
RUN mkdir -p Models && \
    gdown "https://drive.google.com/uc?id=1NsGW_p_MsVxGaAUDsYFRYEmP110nqP9q" \
    -O Models/random_forest_model.pkl

# Copy only required backend Python files
COPY Backend/main.py ./Backend/main.py
COPY Backend/rag.py ./Backend/rag.py

# Copy cleaned dataset
COPY Dataset/cleaned_video_game_sales.csv ./Dataset/cleaned_video_game_sales.csv

EXPOSE 8000

CMD ["uvicorn", "Backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
