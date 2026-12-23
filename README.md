# Escala de Professores

## 1. Firebase (banco de dados gratuito)
1. Em console.firebase.google.com, crie um projeto.
2. Authentication > Método de login > ative **E-mail/senha**.
3. Firestore Database > Criar banco (modo produção). Em **Regras**, cole o conteúdo de `firestore.rules` e publique.
4. Configurações do projeto > Seus apps > Web (</>). Copie os dados para `config.js`.

## 2. Primeiro administrador
1. Authentication > Usuários > Adicionar: e-mail `admin@escola.app` e uma senha forte. Copie o **UID**.
2. Firestore > Iniciar coleção `users` > ID do documento = esse UID, com os campos:
   - `nome` (string): Administrador
   - `login` (string): admin
   - `papel` (string): admin
   - `ativo` (boolean): true

No app, entre com o usuário `admin`.

## 3. GitHub Pages
1. Crie um repositório e envie todos os arquivos para a raiz.
2. Settings > Pages > Deploy from a branch > `main` / `(root)`.

## Uso
Cadastros: crie as classes e depois os professores. Professores marcam os domingos e tocam em Concluído.
Administrador: Calendário > Gerar sugestão > Escala > revisar > Aprovar > Exportar.

## Esqueceu a senha?
Apague a pessoa no app e cadastre com outro usuário (ex.: `maria2`). Ela deve marcar as datas de novo.
