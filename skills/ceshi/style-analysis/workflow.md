# Style Analysis Workflow

Analyze reference videos → Extract visual style → Generate style document → Use for AI storyboard generation

## MCP Tools

| Tool | Purpose |
|------|---------|
| `video-analyzer` | `analyze_video(url)` — transcripts, keyframes, OCR, scene detection |
| `video-analyzer` | `get_video_metadata(url)` — title, description, duration, platform metadata |
| `bilibili-mcp` | `bili_search` / `bili_subtitle` / `bili_danmaku` / `bili_video_info` — B站 specific |
| `bilibili-mcp` | `bili_crawl` — bulk search + comments + subtitles |

## Workflow

### Step 1: Analyze Reference Video

Call `video-analyzer`'s `analyze_video` tool with the video URL:

```
analyze_video("https://youtube.com/watch?v=...")
```

Returns:
- Full transcript with timestamps
- Key frame screenshots (base64)
- OCR text from frames
- Scene change timestamps
- Video metadata

### Step 2: Generate Style Document

Using the analysis results, produce a structured style guide covering:

```
# Video Style Guide: [Video Title]

## 1. Visual Identity
- Color palette (extract dominant colors from keyframes)
- Typography (fonts used in titles/captions, from OCR)
- Graphic elements (icons, shapes, overlays)
- Texture/style (flat, 3D, hand-drawn, paper, etc.)

## 2. Editing Rhythm
- Average clip duration
- Transition types (cut, fade, wipe, morph)
- Pacing pattern (fast/slow sections)
- Beat synchronization points

## 3. Composition Patterns
- Framing rules (center, rule of thirds, asymmetry)
- Text placement zones
- Image/video layout templates
- Motion direction patterns

## 4. Audio Style
- Voiceover tone (energetic, calm, authoritative)
- Background music genre/mood
- Sound effect types and placement
- Silence/pause patterns

## 5. Animation Patterns
- Entrance/exit animations
- Emphasis techniques (zoom, highlight, underline)
- Camera movement (pan, zoom, dolly)
- Kinetic typography style

## 6. Storytelling Structure
- Hook pattern (first 5 seconds)
- Information layering order
- Call-to-action style
- Pacing of information density
```

### Step 3: Match to Skills

Cross-reference the style document with existing skills in `skills/`:

- **hand-drawn** → `skills/animation/hand-drawn.md`
- **vox documentary** → `skills/animation/vox-slideshow.md`
- **kinetic typography** → `skills/animation/kinetic-typo-scene.md`
- **glassmorphism** → `skills/component/glassmorphism-gallery.md`

### Step 4: Generate Storyboard

Feed the style document + script into the matched skill to produce a HyperFrames or Remotion composition automatically.

## Example Commands

```
"Analyze this Vox video and create a style guide: https://youtube.com/watch?v=..."

"Look at this B站 video's visual style: bv123456"

"Generate a storyboard in Vox style for this script using the style guide we created"
```
