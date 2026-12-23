from hmac import compare_digest
from pathlib import Path

from flask import Flask, Response, request

password_file = Path(__file__).with_name("PASSWORD.txt")
PASSWORD = password_file.read_text("utf-8-sig").strip() if password_file.exists() else ""

app = Flask(__name__, static_folder="public", static_url_path="")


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
    return app.send_static_file("index.html")


@app.get("/test")
def sizes():
    return app.send_static_file("test.html")


if __name__ == "__main__":
    print("Password:", "on" if PASSWORD else "off")
    app.run(host="127.0.0.1", port=5024)
