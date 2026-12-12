"""Parse a synthetic message on stdin independently of the JavaScript encoder."""
import hashlib
import json
import sys
from email import policy
from email.parser import BytesParser

message = BytesParser(policy=policy.default).parse(sys.stdin.buffer)
assert message.get_content_type() == "multipart/alternative"
plain, related = message.iter_parts()
assert plain.get_content_type() == "text/plain"
assert related.get_content_type() == "multipart/related"
html, image = related.iter_parts()
assert html.get_content_type() == "text/html"
assert image.get_content_type() == "image/png"
assert image.get_content_disposition() == "inline"
assert "cid:" + image["Content-ID"][1:-1] in html.get_content()
assert all(not part.defects for part in message.walk())
assert not any(message.get_all(key) for key in ["Bcc", "Cc", "From"])
print(json.dumps(dict(subject=str(message["Subject"]), to=str(message["To"]),
                      plain=plain.get_content(), html=html.get_content(),
                      cid=image["Content-ID"], png=hashlib.sha256(image.get_payload(decode=True)).hexdigest())))
