class Link:
    def __init__(self, url_original: str, codigo: str):
        self.__url_original = url_original 
        self.__codigo = codigo

    @property
    def url_original(self):
        return self.__url_original

    @property
    def codigo(self):
        return self.__codigo

    @property
    def url_encurtada(self):
        return f"http://localhost:8080/{self.__codigo}"