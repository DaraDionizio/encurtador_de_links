from fastapi import FastAPI, HTTPException
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, HttpUrl
from encurtador import Encurtador

app = FastAPI(title="MiniLink API")

encurtador = Encurtador()


class LinkDTO(BaseModel):
    url: HttpUrl


@app.get("/")
def inicio():
    return {"mensagem": "MiniLink API funcionando"}


@app.post("/api/links", status_code=201)
def criar_link(dados: LinkDTO):
    link = encurtador.encurtar(str(dados.url))

    return {
        "codigo": link.codigo,
        "url_original": link.url_original,
        "url_encurtada": link.url_encurtada
    }


@app.get("/api/links")
def listar_links():
    return [
        {
            "codigo": link.codigo,
            "url_original": link.url_original,
            "url_encurtada": link.url_encurtada
        }
        for link in encurtador.listar()
    ]


@app.get("/{codigo}")
def redirecionar(codigo: str):
    link = encurtador.consultar(codigo)

    if not link:
        raise HTTPException(
            status_code=404,
            detail="Link não encontrado"
        )

    return RedirectResponse(
        url=link.url_original,
        status_code=302
    )


