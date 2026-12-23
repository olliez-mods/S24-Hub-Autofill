from pathlib import Path

from flask import Flask, send_file

app = Flask(__name__, static_folder=None)


@app.get("/")
def setup():
    return send_file(Path(__file__).with_name("setup.html"), max_age=0)


@app.get("/test")
def sizes():
    return send_file(Path(__file__).with_name("test") / "sizes.html", max_age=0)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5024)
