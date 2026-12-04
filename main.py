import os
from encurtador import Encurtador


def limpar_tela():
    os.system("cls" if os.name == "nt" else "clear")


def pausar():
    input("\nPressione ENTER para continuar...")


def exibir_menu():
    print("================================")
    print("    MINILINK - ENCURTADOR")
    print("================================")
    print("1 - Encurtar link")
    print("2 - Consultar link")
    print("3 - Listar links")
    print("4 - Excluir link")
    print("0 - Sair")
    print("================================")


def main():
    encurtador = Encurtador()

    while True:
        limpar_tela()
        exibir_menu()

        opcao = input("Escolha uma opção: ")

        limpar_tela()

        match opcao:
            case "1":
                print("=== ENCURTAR LINK ===\n")

                url = input("Informe a URL: ")
                link = encurtador.encurtar(url)

                print("\nLink cadastrado com sucesso!")
                print(f"Código: {link.codigo}")
                print(f"Link: {link.url_encurtada}")

            case "2":
                print("=== CONSULTAR LINK ===\n")

                codigo = input("Informe o código: ")
                link = encurtador.consultar(codigo)

                if link:
                    print(f"URL original: {link.url_original}")
                else:
                    print("Link não encontrado.")

            case "3":
                print("=== LISTAR LINKS ===\n")

                links = encurtador.listar()

                if not links:
                    print("Nenhum link cadastrado.")

                for link in links:
                    print("---------------------------")
                    print(f"Código: {link.codigo}")
                    print(f"Original: {link.url_original}")
                    print(f"Encurtado: {link.url_encurtada}")

            case "4":
                print("=== EXCLUIR LINK ===\n")

                codigo = input("Informe o código: ")

                if encurtador.excluir(codigo):
                    print("Link excluído com sucesso!")
                else:
                    print("Link não encontrado.")

            case "0":
                print("Encerrando o programa...")
                break

            case _:
                print("Opção inválida.")

        pausar()


if __name__ == "__main__":
    main()

