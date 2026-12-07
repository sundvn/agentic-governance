# Optional local container for the Streamlit playground. Listens on 8501.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 \
    AG_HOSTED=1 AG_PROVIDER=none AG_CONFIDENTIAL=1 \
    STREAMLIT_BROWSER_GATHER_USAGE_STATS=false

RUN useradd -m appuser
WORKDIR /app

COPY --chown=appuser requirements.txt pyproject.toml README.md ./
RUN pip install -r requirements.txt
COPY --chown=appuser . .
RUN pip install --no-deps .

USER appuser
ENV HOME=/home/appuser
EXPOSE 8501
CMD ["streamlit", "run", "app.py", "--server.address=0.0.0.0", "--server.port=8501", "--server.headless=true", \
     "--browser.gatherUsageStats=false", "--server.fileWatcherType=none"]
