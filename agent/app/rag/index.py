"""Task 4 — índice da FAQ para o RAG.

A Anthropic não oferece embeddings, então a busca é lexical (BM25 simples, sem
dependências extras). Cada trecho é uma seção "## Pergunta" de um arquivo da FAQ
e guarda o arquivo de origem para citação (ex.: "faq/trocas.md").
"""
import math
import re
import unicodedata
from collections import Counter
from dataclasses import dataclass
from functools import lru_cache

from app import config
from app.seguranca import limpar_texto

STOPWORDS = set(
    "a o as os um uma uns umas de do da dos das em no na nos nas por para com sem e ou que "
    "se e eh é qual quais como quando onde quem eu voce vocês voces meu minha meus minhas "
    "posso pode podem ao aos ja já mais muito tem ter ha há foi ser sao são vcs vc".split()
)


@dataclass(frozen=True)
class Trecho:
    texto: str
    fonte: str  # ex.: "faq/trocas.md"
    score: float = 0.0


def _tokens(texto: str) -> list[str]:
    sem_acento = unicodedata.normalize("NFKD", texto.lower())
    sem_acento = "".join(c for c in sem_acento if not unicodedata.combining(c))
    palavras = re.findall(r"[a-z0-9]+", sem_acento)
    # radical tosco (remove plural/sufixos comuns) para "trocar"/"troca"/"trocas" casarem
    return [re.sub(r"(ar|er|ir|as|es|os|s)$", "", p) if len(p) > 4 else p
            for p in palavras if p not in STOPWORDS_NORM]


STOPWORDS_NORM = {
    "".join(c for c in unicodedata.normalize("NFKD", w) if not unicodedata.combining(c)) for w in STOPWORDS
}


@lru_cache(maxsize=1)
def _indice() -> tuple[list[Trecho], list[Counter], float, Counter]:
    trechos: list[Trecho] = []
    for arq in sorted(config.FAQ_DIR.glob("*.md")):
        conteudo = limpar_texto(arq.read_text(encoding="utf-8"))
        titulo = conteudo.splitlines()[0].lstrip("# ").strip() if conteudo else arq.stem
        for bloco in re.split(r"^## ", conteudo, flags=re.M)[1:]:
            trechos.append(Trecho(texto=f"{titulo} — {bloco.strip()}", fonte=f"faq/{arq.name}"))
    tfs = [Counter(_tokens(t.texto)) for t in trechos]
    media = sum(sum(tf.values()) for tf in tfs) / max(len(tfs), 1)
    df: Counter = Counter()
    for tf in tfs:
        df.update(tf.keys())
    return trechos, tfs, media, df


def buscar(consulta: str, k: int = 3) -> list[Trecho]:
    """Devolve até k trechos relevantes (score > 0), do mais para o menos relevante, com a fonte."""
    trechos, tfs, media, df = _indice()
    termos = set(_tokens(consulta))
    n = len(trechos)
    resultado = []
    for trecho, tf in zip(trechos, tfs):
        tam = min(sum(tf.values()), 2 * media)  # trecho gigante não ganha por tamanho
        score = 0.0
        for t in termos & tf.keys():
            f = min(tf[t], 2)  # repetir a mesma palavra não aumenta a relevância (anti keyword stuffing)
            idf = math.log(1 + (n - df[t] + 0.5) / (df[t] + 0.5))
            score += idf * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * tam / media))
        if score > 0:
            resultado.append(Trecho(trecho.texto, trecho.fonte, score))
    return sorted(resultado, key=lambda t: t.score, reverse=True)[:k]
