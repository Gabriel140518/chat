"""Falas do tutorial do aplicativo (voz sintética: Kokoro 82M, licença Apache 2.0, voz pf_dora, pelo sherpa-onnx 1.13).
uso: falas.py <pasta do modelo> <pasta de saída> <parte> <de quantas>      gera um wav por fala
     falas.py junta <pasta de saída>                                       apara o silêncio e grava falas.json (duração de cada fala)"""
import sys, json, numpy as np, soundfile as sf
FALAS = [
 ('abre', 'Veja como fazer um orçamento completo, direto no seu iPhone.'),
 ('p1a', 'Abra o link do aplicativo no Safari e toque em Compartilhar.'), ('p1b', 'Escolha Adicionar à Tela de Início. O ícone fica junto dos outros aplicativos.'),
 ('p2a', 'No primeiro acesso, comece com a base vazia.'), ('p2b', 'Preencha os dados da empresa, a margem e o valor da hora. É uma vez só.'),
 ('p3a', 'Em Cadastros, inclua as peças que você mais usa.'), ('p3b', 'Digite o custo, e o aplicativo calcula o preço de venda com a sua margem.'),
 ('p4a', 'Para fazer um orçamento, toque no sinal de mais.'), ('p4b', 'Cadastre o cliente e o veículo, com a placa e a quilometragem.'), ('p4c', 'Eles ficam salvos para o próximo serviço.'),
 ('p5a', 'Adicione as peças do cadastro e a mão de obra, por hora ou com valor fechado.'), ('p5b', 'O total se atualiza sozinho.'),
 ('p6a', 'Se precisar, dê um desconto e informe as datas do serviço.'), ('p6b', 'Na área de uso interno, você confere o seu resultado. O cliente não vê o custo nem a margem.'),
 ('p7a', 'Toque em Visualizar para ver o orçamento pronto, com a sua marca.'), ('p7b', 'Depois, toque no botão Enviar e escolha o WhatsApp.'),
 ('p8a', 'Quando o cliente autorizar, registre a aprovação.'), ('p8b', 'O orçamento fica bloqueado e entra no resultado do mês.'),
 ('p9a', 'Uma vez por semana, exporte a cópia de segurança em Ajustes.'), ('p9b', 'Os dados ficam só no seu aparelho.'),
 ('fim', 'Mecatéc. Precisão e excelência automotiva.')]
SOM = {'iPhone': 'aifône', 'Safari': 'Safári', 'link': 'linque', 'WhatsApp': 'uótsápi'}      # só pronúncia: nunca aparece na tela
def fala_som(t):
    for a, b in SOM.items(): t = t.replace(a, b)
    return t
if __name__ == '__main__':
    if sys.argv[1] == 'junta':
        d, R = sys.argv[2], {}
        for k, t in FALAS:
            x, fr = sf.read(f'{d}/{k}.wav', dtype='float32'); e = np.convolve(np.abs(x), np.ones(240) / 240, 'same'); i = np.where(e > e.max() * .012)[0]; a, b = max(0, i[0] - int(.02 * fr)), min(len(x), i[-1] + int(.07 * fr)); sf.write(f'{d}/{k}_c.wav', x[a:b], fr); R[k] = {'dur': round((b - a) / fr, 3), 'texto': t}
        json.dump(R, open(f'{d}/falas.json', 'w'), ensure_ascii=False, indent=1); print(round(sum(v['dur'] for v in R.values()), 1), 's de fala'); sys.exit()
    import sherpa_onnx as so
    D, saida, parte, de = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); c = so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(model=D + '/model.onnx', voices=D + '/voices.bin', tokens=D + '/tokens.txt', data_dir=D + '/espeak-ng-data', lang='pt-br'), num_threads=2, provider='cpu'), max_num_sentences=1); t = so.OfflineTts(c)
    for n, (k, x) in enumerate(FALAS):
        if n % de == parte: r = t.generate(fala_som(x), sid=42, speed=1.); sf.write(f'{saida}/{k}.wav', np.array(r.samples, np.float32), r.sample_rate)
