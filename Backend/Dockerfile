
FROM python:3.12-slim

WORKDIR /app

ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

COPY requirements.txt .

RUN pip install --no-cache-dir --upgrade pip

# Install CPU-only PyTorch to avoid downloading GPU libraries
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu

# Install remaining project dependencies
RUN pip install --no-cache-dir -r requirements.txt

COPY Backend ./Backend
COPY Dataset/cleaned_video_game_sales.csv ./Dataset/cleaned_video_game_sales.csv
COPY Models/random_forest_model.pkl ./Models/random_forest_model.pkl

EXPOSE 8000

CMD ["uvicorn", "Backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
