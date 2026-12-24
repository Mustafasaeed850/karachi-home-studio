"""The chat model: a small transformer that turns the words of a message into the words of the requests."""

import sys
from pathlib import Path

import torch
import torch.nn.functional as F
from torch import nn

sys.path.insert(0, str(Path(__file__).parents[2] / "api"))
from understand import LONGEST, LONGEST_WORD, WORDS  # noqa: E402


class Drop(nn.Module):
    """Dropout with one mask for all words of a message, which is much quicker on a processor."""

    def __init__(self, chance):
        super().__init__()
        self.chance = chance

    def forward(self, x):
        if not self.training:
            return x
        return x * (torch.rand(x.shape[0], 1, x.shape[2]) >= self.chance) / (1 - self.chance)


class Attention(nn.Module):
    def __init__(self, size, heads):
        super().__init__()
        self.heads = heads
        self.ask, self.look, self.out = nn.Linear(size, size), nn.Linear(size, 2 * size), nn.Linear(size, size)

    def forward(self, x, source, mask):
        split = lambda t: t.unflatten(-1, (self.heads, -1)).transpose(1, 2)  # noqa: E731
        keys, values = self.look(source).chunk(2, -1)
        return self.out(F.scaled_dot_product_attention(split(self.ask(x)), split(keys), split(values), attn_mask=mask).transpose(1, 2).flatten(2))


class Layer(nn.Module):
    """Looks at the other words, at the message (only when writing), then thinks."""

    def __init__(self, size, heads, drop, writes=False):
        super().__init__()
        self.own, self.own_norm = Attention(size, heads), nn.LayerNorm(size)
        self.message, self.message_norm = (Attention(size, heads), nn.LayerNorm(size)) if writes else (None, None)
        self.think = nn.Sequential(nn.LayerNorm(size), nn.Linear(size, 3 * size), nn.GELU(), nn.Linear(3 * size, size))
        self.drop = Drop(drop)

    def forward(self, x, mask, memory=None, memory_mask=None):
        h = self.own_norm(x)
        x = x + self.drop(self.own(h, h, mask))
        if self.message:
            x = x + self.drop(self.message(self.message_norm(x), memory, memory_mask))
        return x + self.drop(self.think(x))


class ChatModel(nn.Module):
    def __init__(self, known, size=160, heads=4, reads=2, writes=2, drop=0.1):
        super().__init__()
        self.words = nn.Embedding(known + 2, 96, padding_idx=0)
        self.letters = nn.Embedding(64, 24, padding_idx=0)
        self.shapes = nn.ModuleList(nn.Conv1d(24, n, width, padding=width - 1) for n, width in [(40, 2), (64, 3), (64, 4)])  # groups of 2, 3 and 4 letters
        self.join = nn.Linear(96 + 168, size)
        self.reader = nn.ModuleList(Layer(size, heads, drop) for _ in range(reads))
        self.writer = nn.ModuleList(Layer(size, heads, drop, writes=True) for _ in range(writes))
        self.read_norm, self.write_norm = nn.LayerNorm(size), nn.LayerNorm(size)
        self.said = nn.Embedding(len(WORDS), size, padding_idx=0)
        self.places = nn.Parameter(torch.randn(2, LONGEST, size) * 0.02)
        self.bias = nn.Parameter(torch.zeros(len(WORDS)))
        self.drop = Drop(drop)
        nn.init.normal_(self.said.weight, std=size**-0.5)

    def spell(self, letters):
        letters = self.letters(letters).transpose(1, 2)
        return torch.cat([F.relu(shape(letters)).amax(-1) for shape in self.shapes], -1)

    def encode(self, words, letters, at=None):
        """`letters` are those of every word, or of the different words, and then `at` says which word is which."""
        spelled = self.spell(letters.flatten(0, 1)).unflatten(0, words.shape) if at is None else self.spell(letters)[at]
        x = self.drop(self.join(torch.cat([self.words(words), spelled], -1)) + self.places[0, : words.shape[1]])
        mask = (words != 0)[:, None, None]
        for layer in self.reader:
            x = layer(x, mask)
        return self.read_norm(x)

    def decode(self, memory, words, said):
        """Scores of the next word, after every word said so far."""
        x = self.drop(self.said(said) + self.places[1, : said.shape[1]])
        mask = torch.ones(said.shape[1], said.shape[1], dtype=torch.bool, device=said.device).tril()
        for layer in self.writer:
            x = layer(x, mask, memory, (words != 0)[:, None, None])
        return self.write_norm(x) @ self.said.weight.T + self.bias

    def forward(self, words, letters, at, said):
        return self.decode(self.encode(words, letters, at), words, said)


class _Encoder(nn.Module):
    def __init__(self, model):
        super().__init__()
        self.model = model

    def forward(self, words, letters):
        return self.model.encode(words, letters)


class _Decoder(_Encoder):
    def forward(self, memory, words, said):
        return self.model.decode(memory, words, said)[:, -1].log_softmax(-1)


def export(model, folder):
    """Writes encoder.onnx and decoder.onnx."""
    model.eval()
    words, letters, said = torch.randint(1, 5, (2, 7)), torch.randint(1, 5, (2, 7, LONGEST_WORD)), torch.randint(1, 5, (2, 5))
    many, long, begun = {0: "messages", 1: "words"}, {0: "messages"}, {0: "messages", 1: "said"}
    options = {"dynamo": False, "opset_version": 17}
    torch.onnx.export(_Encoder(model), (words, letters), folder / "encoder.onnx", input_names=["words", "letters"], output_names=["memory"], dynamic_axes={"words": many, "letters": many, "memory": many}, **options)
    torch.onnx.export(_Decoder(model), (model.encode(words, letters), words, said), folder / "decoder.onnx", input_names=["memory", "words", "said"], output_names=["scores"], dynamic_axes={"memory": many, "words": many, "said": begun, "scores": long}, **options)
