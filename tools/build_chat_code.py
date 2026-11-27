"""Generate the offline source guide from actual project files. Run from any directory."""
import json,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
entries=[]
def add(name,file,tags,explanation,pattern=None,n=25):
 lines=(root/file).read_text().splitlines(); start=next((i for i,l in enumerate(lines) if pattern and re.search(pattern,l)),0)
 entries.append(dict(name=name,file=file,tags=tags,explanation=explanation,line=start+1,code='\n'.join(f'{i+1}: {lines[i]}' for i in range(start,min(start+n,len(lines))))))
add('home overview','index.html','home homepage navigation cards links hub','The home page uses HTML anchors to navigate to separate world pages. Shared styles control the card layout and script.js animates the background. Each href points to a local HTML file.','class="world-card"',12)
add('world overview','explorer.js','world planet page three js 3d explorer','The engine reads the body data-world attribute, looks up the matching WORLDS object, then fills the page and builds the scene. The same engine serves every body.','const key =',18)
add('sky overview','sky.js','sky map planetarium constellation','The sky engine builds a Three.js scene from SKY data. It converts right ascension and declination into 3D directions, draws stars and constellation lines, and lets visitors change the viewing direction.','function skyDir',15)
add('comparison table','compare.html','compare comparison table planets','The comparison is a static HTML table. Caption labels the table, th scope identifies headers, and each planet name links to its own page. No JavaScript sorts or computes these values.','<table',10)
add('mission overview','mission-form.js','mission log form submit feedback','The submit handler prevents navigation, reads input values, validates the form, writes a confirmation and changes the URL hash. This demo does not transmit data to a server.','missionForm.addEventListener',12)
add('weight calculator','explorer.js','gravity mass weight kilograms pounds calculation','The calculator hides itself when gravity is unavailable. It reads a positive numeric Earth weight, multiplies it by the ratio of local gravity to 9.81, formats the result and updates on input or unit change. This is an equivalent weight display, not a change in mass.','function fillWeightCalculator',19)
add('cross-section','explorer.js','cutaway clipping layers interior anatomy slice','The cutaway uses clipping planes to remove a wedge of the sphere. Colored cut faces show internal layers; the engine updates the clipping planes to match the view.','function buildCutaway',39)
add('starfield','script.js','stars twinkle background canvas animation','createStars sizes the canvas for pixel density and generates randomized positions and phases. drawStars clears the canvas, advances phase, computes opacity with sine, draws circles and schedules the next frame.','function createStars',36)
add('theme button','script.js','theme nebula mode toggle event','The click listener toggles the nebula-mode class on body, updates the pressed state and label, and announces the change.','if \\(themeButton\\)',8)
add('light-year calculator','mission-form.js','distance light year travel days arithmetic','The click listener converts the field to a number, rejects negative/nonfinite values and multiplies light-years by 365.25 to show light-travel days.','const distanceInput',13)
add('world data','worlds.js','worlds data facts stats object planet model','WORLDS is a lookup object keyed by body ID. Each entry stores descriptive text, facts, stats, gravity and rendering settings. explorer.js consumes these values.','const WORLDS',25)
add('sky data','sky-data.js','sky data stars ra dec magnitude','SKY stores stars as arrays of coordinates, magnitude, spectral class and distance. Constellation lines reference star IDs. The sky engine uses these values to position the stars.','const SKY',18)
add('texture generator','textures.js','textures procedural noise skin surface canvas','The texture module generates seeded noise and uses it to paint surface pixels into canvas textures rather than requiring image files. The surface function selects a shader recipe for each kind of body.','function surface',12)
add('camera controls','explorer.js','camera keyboard rotate zoom drag buttons interaction','Button click handlers dispatch actions from data-action; keyboard handlers map keys to the same actions. ResizeObserver keeps the renderer and camera matched to the container.','function wireInteraction',19)
add('animation loop','explorer.js','animate spin rotation orbit frame render','requestAnimationFrame schedules another frame. Delta time is capped, rotation advances when enabled, clipping and controls update, and the renderer draws the scene.','function animate',16)
add('chatbot','chatbot.js','chat assistant ai fact random page context','The assistant reads data-world or the HTML filename, resolves named topics, selects unseen facts from the dataset and looks up actual source excerpts. It ranks source entries with weighted word matching and explains recognized statements using local rules.','const page',22)
add('styles','styles.css','css layout styling responsive colors','The shared stylesheet defines site-wide visual rules. CSS custom properties provide reusable colors and layout values, and selectors apply styles to matching HTML elements.','^:root',25)
# Index remaining functions for precise name lookup; use source comments rather than inventing semantics.
for file in ['explorer.js','textures.js','sky.js','script.js','chatbot.js']:
 lines=(root/file).read_text().splitlines()
 for i,line in enumerate(lines):
  m=re.match(r'\s*(?:async )?function (\w+)\s*\(',line)
  if not m:continue
  name=m.group(1); words=re.sub(r'([a-z])([A-Z])',r'\1 \2',name)
  if any(e['file']==file and e['line']==i+1 for e in entries):continue
  end=next((j for j in range(i+1,len(lines)) if re.match(r'\s*(?:async )?function \w+\s*\(',lines[j])),len(lines))
  add(name,file,words+' '+name,f'{name} is a function in {file}. Its parameters appear in the declaration below; the actual implementation shows the operations and calls it performs. The local statement analyzer explains recognized operations below.',r'^'+re.escape(line)+r'$',min(30,end-i))
(root/'chat-code.js').write_text('window.ORBIT_CODE = '+json.dumps(entries,ensure_ascii=False)+';\n')

files={e["file"] for e in entries} | {p.name for p in root.glob("*.html")} | {"chatbot.css", "explorer.css", "tutor.js", "cloud-learning.js", "cloud-config.js", "ai-aid.js", "intelligence.js", "learn.js", "mission-form.js", "styles.css", "README.md"} | {str(p.relative_to(root)) for p in (root/"tools").glob("*.py")}
with (root/"chat-code.js").open("a") as out: out.write("window.ORBIT_SOURCES = "+json.dumps({f:(root/f).read_text() for f in sorted(files)},ensure_ascii=False)+";\n")
