# Renders the site's illustrative product images with Blender's Python module.
FROM python:3.11-slim-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends libxrender1 libxi6 libxkbcommon0 libsm6 libice6 libgl1 libegl1 libxxf86vm1 libxfixes3 libgomp1 && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir "bpy==4.5.*" "numpy<2" pillow || pip install --no-cache-dir "bpy==4.2.0" "numpy<2" pillow --extra-index-url https://download.blender.org/pypi/
WORKDIR /work
