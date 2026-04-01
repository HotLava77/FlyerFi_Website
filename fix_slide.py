path = "/home/runner/workspace/client/src/pages/resident/ResidentMap3D.tsx"
content = open(path).read()
idx = content.find("setCardSlide")
print(repr(content[idx-200:idx+200]))
