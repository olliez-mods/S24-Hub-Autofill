# Quick S-24

A bookmark that fills out the S-24 on JW Hub. Type the amounts and names, check the S-24 image it makes, and it attaches the image and fills in the form. It never presses **Save**; you check everything and do that yourself.

Works in Chrome on Android and desktop. Not an official tool.

## Run the setup page

```
pip install flask
python serve.py
```

Open http://127.0.0.1:5024, enter your name, and follow the steps to add the bookmark. You can also open `public/index.html` directly.

**Password (optional):** copy `PASSWORD.txt.template` to `PASSWORD.txt`, put your password in it, and restart the server. Any username works.

## Make changes

Edit `s24.js` (the bookmark) or `setup.src.html` (the setup page), then run:

```
node build.js
```

This writes `public/index.html`, so don't edit that file directly. If `s24.js` changed, everyone needs to replace their bookmark.

The bookmark is compressed (deflate + base64) and unpacks itself when used, because Android cuts pasted bookmarks at 5,000 characters and Chrome sync has trouble above that too. The setup page shows the uncompressed code for reading, but Copy and drag always give the compressed one. Accounting blocks unpacked code, so it runs from a hidden frame of the hub home page and works on any hub page.

Keep the bookmark under 5,000 characters including the name; `build.js` prints its size. `/test` has bookmarks from 4 to 9 KB for checking a phone's limit.

## Test

```
node test/run.js
node test/copy.js
node test/drag.js
```

These use a mock hub in headless Chrome, so nothing touches the real one. They need Node 22+ and Chrome in its default Windows location. `run.js` takes about 2.5 minutes. They print results to read, not pass or fail.
