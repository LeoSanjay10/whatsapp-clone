import json
from typing import Dict, Tuple


def parse_stomp_frame(raw: str) -> Tuple[str, Dict[str, str], str]:
    if raw.endswith('\x00'):
        raw = raw[:-1]

    header_body = raw.split('\n\n', 1)
    if len(header_body) == 1:
        header_text = header_body[0]
        body = ''
    else:
        header_text, body = header_body
        if body.endswith('\x00'):
            body = body[:-1]

    lines = header_text.split('\n')
    command = lines[0].strip()
    headers = {}
    for line in lines[1:]:
        if not line:
            continue
        name, _, value = line.partition(':')
        headers[name.strip()] = value.strip()

    return command, headers, body


def parse_json_body(body: str):
    if not body:
        return {}
    try:
        return json.loads(body)
    except json.JSONDecodeError:
        return {}
