"""Example: plug in your own LLM by subclassing Provider (e.g. an internal gateway)."""
from agentic_governance import assess, to_markdown
from agentic_governance.llm import draft_intake
from agentic_governance.llm.providers import Provider, ProviderConfig


class MyGateway(Provider):
    def _chat(self, system: str, user: str) -> str:
        # Call your internal endpoint here and return the text.
        # Keep confidential=True if the gateway runs on localhost.
        raise NotImplementedError


if __name__ == "__main__":
    text = open("examples/procurement_usecase.txt", encoding="utf-8").read()
    intake, info = draft_intake(text, provider=None)  # offline heuristic draft
    print(to_markdown(assess(intake)))
