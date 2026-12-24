"""Falas do tutorial do aplicativo (voz sintética: Kokoro 82M, licença Apache 2.0, voz pf_dora, pelo sherpa-onnx 1.13).
uso: falas.py <pasta do modelo> <pasta de saída> <parte> <de quantas> [só estas falas]      gera um wav por fala
     falas.py junta <pasta de saída>                                       apara o silêncio e grava falas.json (duração de cada fala)"""
import sys, json, numpy as np, soundfile as sf
FALAS = [
 ('abre', 'Veja como fazer um orçamento completo, direto no seu iPhone.'),
 ('p1a', 'Abra o endereço do aplicativo no Safari e toque em Compartilhar.'), ('p1b', 'Escolha Adicionar à Tela de Início e confirme. Depois, abra sempre pelo ícone.'),
 ('p2a', 'Na primeira vez, confira os dados da empresa e toque em Está tudo certo.'),
 ('p3a', 'Na engrenagem, escreva as formas de pagamento e a sua garantia.'), ('p3b', 'Em Preços e margem, informe o percentual sobre o custo e o valor da hora.'),
 ('p4a', 'Toque em Novo orçamento. Se já é cliente, busque pelo nome ou pela placa.'), ('p4b', 'Se é novo, cadastre o nome e o telefone.'), ('p4c', 'Depois, o veículo, com a placa, a marca, o modelo e a quilometragem.'),
 ('p5a', 'Busque a peça no catálogo. São mais de mil já cadastradas.'), ('p5b', 'Digite o custo, e o aplicativo sugere o preço de venda.'), ('p5c', 'O preço fica gravado para os próximos orçamentos.'), ('p5d', 'Repita com as outras peças e ajuste a quantidade.'),
 ('p6a', 'Em Serviços, escolha a mão de obra e digite o valor.'), ('p6b', 'Em Valores, dê um desconto, se quiser. O total se atualiza sozinho.'), ('p6c', 'O resultado da oficina é particular. O cliente nunca vê.'),
 ('p7a', 'Toque em Finalizar orçamento. A imagem fica pronta, com a sua marca.'), ('p7b', 'Agora é só compartilhar no WhatsApp.'),
 ('p8a', 'Na volta, confirme que o cliente recebeu.'), ('p8b', 'Quando ele responder, toque no botão Aprovou. O valor entra no painel do mês.'),
 ('p9a', 'Uma vez por semana, faça a cópia de segurança e guarde no iCloud.'), ('p9b', 'Os dados ficam só no seu aparelho.'),
 ('fim', 'Mecatéc. Precisão e excelência automotiva.')]
SOM = {'iPhone': 'aifône', 'iCloud': 'aicláudi', 'Safari': 'Safári', 'WhatsApp': 'uótsápi'}      # só pronúncia: nunca aparece na tela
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
        if n % de == parte and (len(sys.argv) < 6 or k in sys.argv[5:]): r = t.generate(fala_som(x), sid=42, speed=1.); sf.write(f'{saida}/{k}.wav', np.array(r.samples, np.float32), r.sample_rate)
