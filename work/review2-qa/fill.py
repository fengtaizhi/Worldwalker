from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
from lxml import etree as E
import sys

root = Path(__file__).resolve().parents[2]
source = Path("C:/Users/30639/Downloads/Progress Review 2 Advanced Practice.docx")
target = root / "outputs/Worldwalker - Advanced Practice Progress Review 2.docx"
w = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
names = sys.argv[1:]

answers = {
    1: "Steven Woodhouse",
    3: (
        "Since Review 1, I have developed Worldwalker into a single-player card-game prototype. "
        "I compared real-time and alternating-turn versions, then used alternating turns and tactical pause for the PvE campaign. "
        "I implemented a first-play tutorial, branching encounters, card-pack rewards, deck editing, relics and achievements. "
        "I adapted the player build for landscape touch controls, packaged an Android build in a Godot WebView and submitted it to TapTap. "
        "I also built a simulator to compare deck-building strategies and log card interactions."
    ),
    4: (
        "Tactical pause gives players time to plan overlapping deployments before the timers resume. "
        "Players reported that card descriptions were too long, so I added a short summary on the card and kept the numbered rules available in the details view. "
        "I also simplified mobile targeting and kept the hand visible. "
        "A seeded test compared five drafting strategies across 1,250 simulated Chapter 1 runs and highlighted boss difficulty for further testing. "
        "The TapTap trial exposed an Android launch issue and a naming mismatch in the submission. "
        "I fixed the launch issue and resubmitted version 0.1.8 after aligning the privacy-policy title and text."
    ),
    5: (
        "I need more first-time players to test whether they can explain parallel deployment and turn-end banishment, and complete an initial encounter without help. "
        "I will record rules errors, requests for help and points where players stop, then compare the short card text with the earlier presentation. "
        "I will use fixed-seed tests to isolate boss deck changes before testing those changes with players. "
        "I also need to improve mobile regression testing and record each build, test result and design decision. "
        "I direct the design and evaluation, and use AI assistance for implementation, localisation and draft artwork."
    ),
}
if names:
    answers[0] = names[0]
if len(names) > 1:
    answers[1] = names[1]
if len(names) > 2:
    date_iso, display_date = names[2:4]
    answers[2] = display_date

with ZipFile(source) as original:
    parts = {item.filename: original.read(item) for item in original.infolist()}
xml = E.fromstring(parts["word/document.xml"])
controls = list(xml.iter(w + "sdt"))
assert len(controls) == 8
for index, answer in answers.items():
    props = controls[index].find(w + "sdtPr")
    content = controls[index].find(w + "sdtContent")
    (node,) = list(content.iter(w + "t"))
    assert node.text.startswith("Click or tap")
    node.text = answer
    placeholder = props.find(w + "showingPlcHdr")
    if placeholder is not None:
        props.remove(placeholder)
    for style in list(content.iter(w + "rStyle")):
        if style.get(w + "val") == "PlaceholderText":
            style.getparent().remove(style)
    if index == 2:
        props.find(w + "date").set(w + "fullDate", date_iso + "T00:00:00Z")
parts["word/document.xml"] = E.tostring(xml, encoding="UTF-8", xml_declaration=True, standalone=True)
with ZipFile(target, "w", ZIP_DEFLATED) as revised:
    for name, data in parts.items():
        revised.writestr(name, data)

with ZipFile(source) as original, ZipFile(target) as revised:
    assert revised.testzip() is None
    assert [name for name in original.namelist() if original.read(name) != revised.read(name)] == ["word/document.xml"]
    stripped = []
    for package in (original, revised):
        tree = E.fromstring(package.read("word/document.xml"))
        controls = list(tree.iter(w + "sdt"))
        for index in answers:
            controls[index].getparent().remove(controls[index])
        stripped.append(E.tostring(tree))
    assert stripped[0] == stripped[1]
print(target)
