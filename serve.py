from hmac import compare_digest
from pathlib import Path

from flask import Flask, Response, request, send_file

HERE = Path(__file__).parent
password_file = HERE / "PASSWORD.txt"
PASSWORD = password_file.read_text("utf-8-sig").strip() if password_file.exists() else ""

app = Flask(__name__, static_folder=None)

@app.before_request
def check_password():
    if not PASSWORD:
        return None
    given = (request.authorization and request.authorization.password) or ""
    if compare_digest(given.encode(), PASSWORD.encode()):
        return None
    return Response("Password required", 401, {"WWW-Authenticate": 'Basic realm="Quick S-24", charset="UTF-8"'})

@app.get("/")
def setup():
    return send_file(HERE / "setup.html", max_age=0)

@app.get("/test")
def sizes():
    return send_file(HERE / "test" / "sizes.html", max_age=0)

if __name__ == "__main__":
    print("Password:", "on" if PASSWORD else "off")
    app.run(host="127.0.0.1", port=5024)
