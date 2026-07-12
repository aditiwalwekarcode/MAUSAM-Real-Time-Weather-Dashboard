# Mausam - Single Developer Workflow Rules

These rules customize agent behavior specifically for rapid, lightweight development in this single-developer project workspace.

## Workflow Rules

1. **Lightweight Planning**:
   - For simple bug fixes, UI styling, and minor tweaks, bypass formal, multi-step implementation plans. Go straight to execution.
   - For larger features, present a brief bulleted plan in the chat for quick user alignment instead of writing extensive external plan markdown files.

2. **Direct Execution**:
   - Focus on rapid, direct file replacements and modifications.
   - Keep console error output transparent and visible directly in the browser logs or debug overlays for fast loop troubleshooting.

3. **Code Style & Structure**:
   - Maintain all logic in cleanly-commented, single files (`index.html`, `style.css`, `script.js`) to keep the project light, responsive, and free of complex build-system pipelines.
