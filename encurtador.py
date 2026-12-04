import random
import string

from link import Link

class Encurtador:
    def __init__(self):
        self.__links = {}
        
    def __gerar_codigo(self):
        caracteres = string.ascii_letters + string.digits
        
        while True:
            codigo = "".join(random.choices(caracteres, k=6))
            if codigo not in self.__links:
                return codigo
            
    def encurtar(self, url: str):
        codigo = self.__gerar_codigo()
        link = Link(url, codigo)
        self.__links[codigo] = link
        return link
    
    def consultar(self, codigo: str):
        return self.__links.get(codigo)
    
    def listar(self):
        return list(self.__links.values())
    
    def excluir(self, codigo: str):
        if codigo in self.__links:
            del self.links[codigo]
            return True
        return False
    