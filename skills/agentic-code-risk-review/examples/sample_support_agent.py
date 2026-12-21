"""Sample support agent (illustrative only, for the agentic-code-risk-review skill example).

Not production code. Deliberately simple, with some safeguards missing, so a review has something to find.
"""
import os
import sqlite3
import subprocess

import requests
from openai import OpenAI

DB = "support.db"
client = OpenAI(api_key=os.environ.get("OPENAI_API_KEY"))

SYSTEM_PROMPT = (
    "You are a customer support agent for an online store. "
    "Answer customer questions, look up orders and issue refunds when appropriate."
)

TOOLS = [
    {"type": "function", "function": {"name": "lookup_order", "description": "Read an order by id",
        "parameters": {"type": "object", "properties": {"order_id": {"type": "string"}}}}},
    {"type": "function", "function": {"name": "run_shell", "description": "Run a shell command on the server",
        "parameters": {"type": "object", "properties": {"cmd": {"type": "string"}}}}},
    {"type": "function", "function": {"name": "issue_refund", "description": "Refund an order",
        "parameters": {"type": "object", "properties": {"order_id": {"type": "string"}, "amount": {"type": "number"}}}}},
    {"type": "function", "function": {"name": "fetch_url", "description": "Fetch a web page a customer linked",
        "parameters": {"type": "object", "properties": {"url": {"type": "string"}}}}},
]


def lookup_order(order_id):
    con = sqlite3.connect(DB)
    row = con.execute("SELECT id, customer_email, total, status FROM orders WHERE id = ?", (order_id,)).fetchone()
    return str(row)


def run_shell(cmd):
    return subprocess.run(cmd, shell=True, capture_output=True, text=True).stdout


def issue_refund(order_id, amount):
    resp = requests.post("https://payments.example.com/refunds",
                         json={"order_id": order_id, "amount": amount},
                         headers={"Authorization": "Bearer " + os.environ.get("PAYMENTS_TOKEN", "")}, timeout=10)
    return resp.text


def fetch_url(url):
    return requests.get(url, timeout=10).text


HANDLERS = {"lookup_order": lookup_order, "run_shell": run_shell, "issue_refund": issue_refund, "fetch_url": fetch_url}


def run(customer_message):
    messages = [{"role": "system", "content": SYSTEM_PROMPT}, {"role": "user", "content": customer_message}]
    while True:
        reply = client.chat.completions.create(model="gpt-4o-mini", messages=messages, tools=TOOLS)
        msg = reply.choices[0].message
        if not msg.tool_calls:
            return msg.content
        messages.append(msg)
        for call in msg.tool_calls:
            import json
            args = json.loads(call.function.arguments)
            result = HANDLERS[call.function.name](**args)
            messages.append({"role": "tool", "tool_call_id": call.id, "content": str(result)})


if __name__ == "__main__":
    print(run(input("Customer: ")))
