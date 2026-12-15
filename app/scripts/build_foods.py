#!/usr/bin/env python3
"""
Gera o banco de alimentos do app (src/data/foods.json e src/data/market.json).

Fontes:
- TACO, 4ª edição (NEPA/Unicamp), via CSV do projeto comunitário taco-api (MIT).
  Uso em desenvolvimento e testes. ANTES DE VENDER: licenciar a TBCA ou confirmar
  por escrito os termos da TACO com a NEPA/Unicamp.
- "rotulo": valores médios de rótulos de produtos comuns no Brasil (genéricos).
- "usda": FoodData Central (domínio público), para itens que a TACO não tem.
- "calc": calculado a partir de itens da TACO (ex.: macarrão cru -> cozido).

Medidas caseiras, porções e preços são APROXIMAÇÕES para a Fase A e devem
ser revisadas pelo nutricionista responsável técnico. Preços: estimativa de
supermercado (dez/2026), em R$ por kg do item de mercado.

Uso: python3 scripts/build_foods.py
"""
import csv
import json
import os
import re
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(HERE, '..', 'src', 'data')


def load_taco():
    foods = {r['id']: r for r in csv.DictReader(open(os.path.join(HERE, 'taco', 'food.csv'), encoding='utf-8'))}
    nut = {r['foodId']: r for r in csv.DictReader(open(os.path.join(HERE, 'taco', 'nutrients.csv'), encoding='utf-8'))}
    out = {}
    for i, f in foods.items():
        n = nut[i]

        def num(k):
            v = (n.get(k) or '').strip()
            try:
                return float(v)
            except ValueError:
                return 0.0
        out[int(i)] = {
            'name': f['name'].strip(),
            'kcal': num('kcal'), 'p': num('protein'), 'c': num('carbohydrates'),
            'f': num('lipids'), 'fib': num('dietaryFiber'), 'na': num('sodium'),
        }
    return out


TACO = load_taco()

# ---------------------------------------------------------------------------
# Itens de mercado: o que se compra (cru, inteiro), com preço por kg.
# cat: hortifruti | acougue | peixaria | mercearia | laticinios | padaria | frios | bebidas
# unit: unidade de compra para exibir na lista (rótulo, gramas)
# ---------------------------------------------------------------------------
MARKET = {}


def M(id, name, cat, price, unit=None, shelf=None):
    MARKET[id] = {'id': id, 'name': name, 'cat': cat, 'pricePerKg': price}
    if unit:
        MARKET[id]['unit'] = {'label': unit[0], 'g': unit[1]}
    if shelf:
        MARKET[id]['shelfDays'] = shelf


# Mercearia
M('arroz-branco', 'Arroz branco (cru)', 'mercearia', 6.5, ('pacote 1 kg', 1000))
M('arroz-integral', 'Arroz integral (cru)', 'mercearia', 9.0, ('pacote 1 kg', 1000))
M('feijao-carioca', 'Feijão carioca (cru)', 'mercearia', 8.5, ('pacote 1 kg', 1000))
M('feijao-preto', 'Feijão preto (cru)', 'mercearia', 9.0, ('pacote 1 kg', 1000))
M('feijao-fradinho', 'Feijão fradinho (cru)', 'mercearia', 12.0, ('pacote 500 g', 500))
M('lentilha', 'Lentilha (crua)', 'mercearia', 16.0, ('pacote 500 g', 500))
M('grao-de-bico', 'Grão-de-bico (cru)', 'mercearia', 18.0, ('pacote 500 g', 500))
M('macarrao', 'Macarrão (cru)', 'mercearia', 10.0, ('pacote 500 g', 500))
M('macarrao-integral', 'Macarrão integral (cru)', 'mercearia', 16.0, ('pacote 500 g', 500))
M('aveia', 'Aveia em flocos', 'mercearia', 14.0, ('pacote 500 g', 500))
M('granola', 'Granola', 'mercearia', 30.0, ('pacote 500 g', 500))
M('chia', 'Chia', 'mercearia', 40.0, ('pacote 200 g', 200))
M('linhaca', 'Linhaça', 'mercearia', 20.0, ('pacote 200 g', 200))
M('farinha-mandioca', 'Farinha de mandioca', 'mercearia', 9.0, ('pacote 500 g', 500))
M('farofa-pronta', 'Farofa pronta', 'mercearia', 16.0, ('pacote 400 g', 400))
M('tapioca-goma', 'Goma de tapioca (hidratada)', 'mercearia', 14.0, ('pacote 500 g', 500))
M('flocao-milho', 'Flocão de milho (cuscuz)', 'mercearia', 6.0, ('pacote 500 g', 500))
M('fuba', 'Fubá', 'mercearia', 6.0, ('pacote 1 kg', 1000))
M('milho-lata', 'Milho verde em lata', 'mercearia', 20.0, ('lata 170 g', 170))
M('ervilha-lata', 'Ervilha em lata', 'mercearia', 20.0, ('lata 170 g', 170))
M('seleta-lata', 'Seleta de legumes em lata', 'mercearia', 22.0, ('lata 170 g', 170))
M('palmito', 'Palmito em conserva', 'mercearia', 45.0, ('vidro 300 g', 300))
M('molho-tomate', 'Molho de tomate', 'mercearia', 14.0, ('sachê 300 g', 300))
M('atum-lata', 'Atum em lata', 'mercearia', 75.0, ('lata 120 g drenado', 120))
M('sardinha-lata', 'Sardinha em lata', 'mercearia', 45.0, ('lata 125 g', 125))
M('pts', 'Proteína de soja texturizada', 'mercearia', 25.0, ('pacote 500 g', 500))
M('azeite', 'Azeite de oliva', 'mercearia', 60.0, ('garrafa 500 ml', 460))
M('oleo', 'Óleo de soja', 'mercearia', 9.0, ('garrafa 900 ml', 830))
M('oleo-coco', 'Óleo de coco', 'mercearia', 70.0, ('pote 200 ml', 185))
M('pasta-amendoim', 'Pasta de amendoim integral', 'mercearia', 40.0, ('pote 500 g', 500))
M('amendoim', 'Amendoim torrado', 'mercearia', 20.0, ('pacote 500 g', 500))
M('castanha-caju', 'Castanha-de-caju', 'mercearia', 90.0, ('pacote 100 g', 100))
M('castanha-para', 'Castanha-do-pará', 'mercearia', 100.0, ('pacote 100 g', 100))
M('amendoa', 'Amêndoa', 'mercearia', 90.0, ('pacote 100 g', 100))
M('nozes', 'Nozes', 'mercearia', 95.0, ('pacote 100 g', 100))
M('uva-passa', 'Uva-passa', 'mercearia', 40.0, ('pacote 100 g', 100))
M('tamara', 'Tâmara', 'mercearia', 60.0, ('pacote 200 g', 200))
M('mel', 'Mel', 'mercearia', 40.0, ('pote 300 g', 300))
M('acucar', 'Açúcar', 'mercearia', 5.0, ('pacote 1 kg', 1000))
M('cafe', 'Café em pó', 'mercearia', 50.0, ('pacote 500 g', 500))
M('cha', 'Chá (sachês)', 'mercearia', 120.0, ('caixa 15 sachês', 15))
M('achocolatado', 'Achocolatado', 'mercearia', 25.0, ('pote 400 g', 400))
M('chocolate', 'Chocolate', 'mercearia', 70.0, ('barra 90 g', 90))
M('doces', 'Doces e sobremesas', 'mercearia', 40.0)
M('whey', 'Whey protein', 'mercearia', 160.0, ('pote 900 g', 900))
M('barra-proteina', 'Barra de proteína', 'mercearia', 140.0, ('unidade 45 g', 45))
M('cereal-matinal', 'Cereal matinal', 'mercearia', 35.0, ('caixa 300 g', 300))
M('biscoitos', 'Biscoitos', 'mercearia', 30.0, ('pacote 200 g', 200))
M('maionese', 'Maionese', 'mercearia', 25.0, ('pote 250 g', 250))
M('temperos', 'Temperos e molhos', 'mercearia', 30.0)
# Padaria
M('pao-frances', 'Pão francês', 'padaria', 18.0, ('unidade', 50), 2)
M('pao-forma', 'Pão de forma', 'padaria', 16.0, ('pacote 500 g', 500), 7)
M('pao-integral', 'Pão de forma integral', 'padaria', 20.0, ('pacote 450 g', 450), 7)
M('pao-outros', 'Pães especiais', 'padaria', 25.0, ('pacote 400 g', 400), 5)
M('wrap', 'Pão folha (wrap)', 'padaria', 30.0, ('pacote 6 un.', 240), 15)
M('pao-de-queijo', 'Pão de queijo congelado', 'padaria', 35.0, ('pacote 400 g', 400), 60)
M('salgados', 'Salgados e lanches prontos', 'padaria', 45.0)
M('bolo', 'Bolo pronto', 'padaria', 30.0, ('unidade 400 g', 400), 5)
# Açougue / peixaria
M('peito-frango', 'Peito de frango (filé)', 'acougue', 22.0, None, 3)
M('coxa-frango', 'Coxa de frango', 'acougue', 14.0, None, 3)
M('sobrecoxa', 'Sobrecoxa de frango', 'acougue', 15.0, None, 3)
M('frango-inteiro', 'Frango inteiro', 'acougue', 13.0, None, 3)
M('patinho', 'Patinho (bife)', 'acougue', 48.0, None, 3)
M('patinho-moido', 'Patinho moído', 'acougue', 46.0, None, 2)
M('acem-moido', 'Acém moído', 'acougue', 36.0, None, 2)
M('acem', 'Acém (peça)', 'acougue', 38.0, None, 3)
M('alcatra', 'Alcatra', 'acougue', 55.0, None, 3)
M('contra-file', 'Contrafilé', 'acougue', 55.0, None, 3)
M('coxao-mole', 'Coxão mole', 'acougue', 46.0, None, 3)
M('musculo', 'Músculo', 'acougue', 38.0, None, 3)
M('file-mignon', 'Filé mignon', 'acougue', 85.0, None, 3)
M('maminha', 'Maminha', 'acougue', 50.0, None, 3)
M('picanha', 'Picanha', 'acougue', 75.0, None, 3)
M('lagarto', 'Lagarto', 'acougue', 48.0, None, 3)
M('fraldinha', 'Fraldinha', 'acougue', 50.0, None, 3)
M('costela', 'Costela bovina', 'acougue', 32.0, None, 3)
M('carne-seca', 'Carne seca', 'acougue', 60.0, None, 30)
M('figado', 'Fígado bovino', 'acougue', 25.0, None, 2)
M('lombo', 'Lombo suíno', 'acougue', 28.0, None, 3)
M('pernil', 'Pernil suíno', 'acougue', 25.0, None, 3)
M('bisteca', 'Bisteca suína', 'acougue', 24.0, None, 3)
M('hamburguer', 'Hambúrguer bovino', 'acougue', 45.0, ('caixa 672 g', 672), 90)
M('linguica', 'Linguiça', 'acougue', 28.0, None, 7)
M('tilapia', 'Filé de tilápia', 'peixaria', 55.0, None, 2)
M('merluza', 'Filé de merluza', 'peixaria', 40.0, None, 2)
M('salmao', 'Salmão', 'peixaria', 95.0, None, 2)
M('sardinha', 'Sardinha fresca', 'peixaria', 20.0, None, 2)
M('camarao', 'Camarão', 'peixaria', 80.0, None, 2)
M('peixe-outros', 'Peixe (outros)', 'peixaria', 45.0, None, 2)
M('bacalhau', 'Bacalhau', 'peixaria', 110.0, None, 30)
# Frios e laticínios
M('ovos', 'Ovos', 'laticinios', 20.0, ('dúzia', 600), 21)
M('ovo-codorna', 'Ovos de codorna', 'laticinios', 35.0, ('bandeja 30 un.', 300), 21)
M('leite', 'Leite integral', 'laticinios', 5.5, ('litro', 1000), 7)
M('leite-desnatado', 'Leite desnatado', 'laticinios', 5.5, ('litro', 1000), 7)
M('leite-sem-lactose', 'Leite sem lactose', 'laticinios', 6.5, ('litro', 1000), 7)
M('leite-po', 'Leite em pó', 'laticinios', 45.0, ('pacote 400 g', 400), 90)
M('bebida-soja', 'Bebida de soja', 'laticinios', 9.0, ('litro', 1000), 7)
M('iogurte-natural', 'Iogurte natural', 'laticinios', 14.0, ('pote 170 g', 170), 15)
M('iogurte-grego', 'Iogurte grego natural', 'laticinios', 30.0, ('pote 100 g', 100), 15)
M('iogurte-proteico', 'Iogurte proteico', 'laticinios', 28.0, ('pote 250 g', 250), 15)
M('queijo-minas', 'Queijo minas frescal', 'laticinios', 45.0, ('peça 500 g', 500), 10)
M('mussarela', 'Queijo mussarela', 'frios', 50.0, None, 10)
M('queijo-prato', 'Queijo prato', 'frios', 55.0, None, 10)
M('ricota', 'Ricota', 'laticinios', 30.0, ('peça 250 g', 250), 7)
M('cottage', 'Queijo cottage', 'laticinios', 45.0, ('pote 200 g', 200), 10)
M('requeijao', 'Requeijão', 'laticinios', 40.0, ('copo 200 g', 200), 15)
M('parmesao', 'Queijo parmesão ralado', 'laticinios', 110.0, ('pacote 50 g', 50), 30)
M('manteiga', 'Manteiga', 'laticinios', 55.0, ('pote 200 g', 200), 30)
M('margarina', 'Margarina', 'laticinios', 25.0, ('pote 250 g', 250), 60)
M('creme-leite', 'Creme de leite', 'laticinios', 25.0, ('caixa 200 g', 200), 60)
M('peito-peru', 'Peito de peru fatiado', 'frios', 70.0, None, 7)
M('presunto', 'Presunto', 'frios', 45.0, None, 7)
M('frios-outros', 'Frios (outros)', 'frios', 50.0, None, 10)
M('tofu', 'Tofu', 'laticinios', 40.0, ('peça 300 g', 300), 10)
# Hortifrúti
for mid, name, price, unit, shelf in [
    ('banana', 'Banana', 6.0, ('unidade', 100), 5), ('maca', 'Maçã', 10.0, ('unidade', 150), 15),
    ('laranja', 'Laranja', 4.0, ('unidade', 200), 10), ('mamao', 'Mamão papaia', 8.0, ('unidade', 400), 5),
    ('mamao-formosa', 'Mamão formosa', 6.0, None, 5), ('manga', 'Manga', 8.0, ('unidade', 400), 6),
    ('abacaxi', 'Abacaxi', 4.0, ('unidade', 1500), 5), ('melancia', 'Melancia', 3.0, None, 7),
    ('melao', 'Melão', 6.0, ('unidade', 1500), 7), ('morango', 'Morango', 25.0, ('bandeja 250 g', 250), 3),
    ('uva', 'Uva', 15.0, ('bandeja 500 g', 500), 6), ('kiwi', 'Kiwi', 25.0, ('unidade', 80), 10),
    ('pera', 'Pera', 14.0, ('unidade', 150), 10), ('goiaba', 'Goiaba', 9.0, ('unidade', 180), 5),
    ('abacate', 'Abacate', 9.0, ('unidade', 600), 5), ('tangerina', 'Tangerina', 7.0, ('unidade', 150), 7),
    ('acerola', 'Acerola', 18.0, None, 3), ('maracuja', 'Maracujá', 12.0, ('unidade', 150), 10),
    ('acai', 'Polpa de açaí', 30.0, ('pacote 100 g', 100), 90), ('frutas-outras', 'Frutas (outras)', 12.0, None, 5),
    ('alface', 'Alface', 13.0, ('pé', 300), 5), ('rucula', 'Rúcula', 25.0, ('maço', 150), 4),
    ('agriao', 'Agrião', 20.0, ('maço', 200), 4), ('folhas-outras', 'Folhas (outras)', 18.0, ('maço', 200), 4),
    ('tomate', 'Tomate', 8.0, ('unidade', 120), 7), ('pepino', 'Pepino', 6.0, ('unidade', 250), 7),
    ('cenoura', 'Cenoura', 5.0, ('unidade', 120), 15), ('beterraba', 'Beterraba', 5.0, ('unidade', 180), 15),
    ('repolho', 'Repolho', 4.0, ('unidade', 1500), 15), ('repolho-roxo', 'Repolho roxo', 6.0, ('unidade', 1000), 15),
    ('cebola', 'Cebola', 5.0, ('unidade', 150), 30), ('pimentao', 'Pimentão', 10.0, ('unidade', 150), 7),
    ('couve', 'Couve-manteiga', 15.0, ('maço', 200), 4), ('espinafre', 'Espinafre', 20.0, ('maço', 250), 4),
    ('brocolis', 'Brócolis', 15.0, ('unidade', 500), 5), ('couve-flor', 'Couve-flor', 10.0, ('unidade', 700), 6),
    ('abobrinha', 'Abobrinha', 7.0, ('unidade', 300), 7), ('berinjela', 'Berinjela', 7.0, ('unidade', 300), 7),
    ('chuchu', 'Chuchu', 5.0, ('unidade', 300), 10), ('vagem', 'Vagem', 12.0, None, 5),
    ('abobora', 'Abóbora cabotiá', 5.0, None, 30), ('quiabo', 'Quiabo', 12.0, None, 4),
    ('legumes-outros', 'Legumes (outros)', 9.0, None, 7), ('batata', 'Batata', 6.0, None, 20),
    ('batata-doce', 'Batata-doce', 6.0, None, 20), ('mandioca', 'Mandioca', 6.0, None, 7),
    ('inhame', 'Inhame / cará', 9.0, None, 20), ('mandioquinha', 'Mandioquinha', 14.0, None, 7),
    ('limao', 'Limão', 6.0, ('unidade', 100), 15),
]:
    M(mid, name, 'hortifruti', price, unit, shelf)
M('bebidas', 'Bebidas', 'bebidas', 8.0)
M('suco-laranja', 'Suco de laranja integral', 'bebidas', 12.0, ('garrafa 900 ml', 900), 7)
M('agua-coco', 'Água de coco', 'bebidas', 10.0, ('caixa 1 L', 1000), 7)
M('preparados', 'Pratos prontos', 'mercearia', 40.0)

# ---------------------------------------------------------------------------
# Tipos (kinds): valores padrão por tipo de alimento.
# zone: base | leguminosa | proteina | salada | legume | extra | fruta | copo | tigela | pao
# roles (para o gerador de cardápio):
#   carb_base, bread, legume, protein_main, protein_light, veg_raw, veg_cooked,
#   fruit, fat_add, fat_food, cereal, dairy_drink, drink, sweet, mixed
# meals: cafe, lanche, almoco, jantar, ceia
# portion: (mín, típica, máx) em gramas
# ---------------------------------------------------------------------------
LUNCH = ['almoco', 'jantar']
SNACK = ['cafe', 'lanche', 'ceia']
ALL = ['cafe', 'lanche', 'almoco', 'jantar', 'ceia']

KINDS = {
    'arroz': dict(zone='base', roles=['carb_base'], meals=LUNCH, measures=[('colher de sopa cheia', 25), ('colher de servir', 45), ('escumadeira cheia', 90)], portion=(50, 140, 350), step=5, look=('grains', '#F6F2E8', '#E2DACB')),
    'massa': dict(zone='base', roles=['carb_base'], meals=LUNCH, measures=[('pegador', 60), ('prato raso', 220)], portion=(60, 160, 400), step=10, look=('pasta', '#F0CF7E', '#D9AE52'), tags=['gluten']),
    'tuberculo': dict(zone='base', roles=['carb_base'], meals=LUNCH + ['cafe', 'lanche'], measures=[('colher de sopa', 30), ('pedaço médio', 80), ('unidade média', 130)], portion=(60, 150, 400), step=10, look=('chunks', '#E9B872', '#C98F44')),
    'cuscuz': dict(zone='pao', roles=['carb_base', 'bread'], meals=['cafe', 'jantar', 'lanche'], measures=[('fatia', 60), ('colher de sopa', 20)], portion=(60, 120, 300), step=10, look=('mash', '#F2C94C', '#E0A82E')),
    'pao': dict(zone='pao', roles=['bread'], meals=['cafe', 'lanche', 'ceia'], measures=[('fatia', 25)], unit=('fatia', 25), portion=(25, 50, 150), step=25, look=('bread_slice', '#D9A45B', '#F3DFB8'), tags=['gluten']),
    'feijao': dict(zone='leguminosa', roles=['legume'], meals=LUNCH, measures=[('concha média', 100), ('concha cheia', 140), ('colher de sopa', 20)], portion=(40, 100, 280), step=10, look=('beans', '#8B5A3C', '#5E3B26')),
    'carne': dict(zone='proteina', roles=['protein_main'], meals=LUNCH, measures=[('bife médio', 100), ('pedaço pequeno', 60), ('colher de sopa (moída)', 25)], portion=(60, 120, 300), step=10, look=('steak', '#7A3E2B', '#A35A3F'), tags=['meat']),
    'frango': dict(zone='proteina', roles=['protein_main'], meals=LUNCH, measures=[('filé médio', 100), ('pedaço pequeno', 60), ('colher de sopa (desfiado)', 25)], portion=(60, 130, 300), step=10, look=('fillet', '#E6C08F', '#B9874F'), tags=['meat']),
    'peixe': dict(zone='proteina', roles=['protein_main'], meals=LUNCH, measures=[('filé médio', 120), ('posta média', 100)], portion=(80, 140, 300), step=10, look=('fish', '#F1E4D2', '#D9C3A5'), tags=['fish']),
    'suino': dict(zone='proteina', roles=['protein_main'], meals=LUNCH, measures=[('fatia média', 80), ('bife médio', 100)], portion=(60, 120, 260), step=10, look=('steak', '#C98B6B', '#E3AF8F'), tags=['meat']),
    'ovo': dict(zone='proteina', roles=['protein_main', 'protein_light'], meals=ALL, measures=[('unidade', 50)], unit=('unidade', 50), portion=(50, 100, 200), step=50, look=('egg', '#FFFFFF', '#F6B91C'), tags=['egg']),
    'frios': dict(zone='proteina', roles=['protein_light'], meals=SNACK, measures=[('fatia', 15)], unit=('fatia', 15), portion=(15, 30, 90), step=15, look=('cheese', '#F2B8A8', '#E79C88'), tags=['meat', 'processado']),
    'queijo': dict(zone='proteina', roles=['protein_light'], meals=SNACK, measures=[('fatia', 20)], unit=('fatia', 20), portion=(20, 30, 90), step=10, look=('cheese', '#F7E7A1', '#EBD67C'), tags=['dairy', 'lactose']),
    'cremoso': dict(zone='extra', roles=['protein_light'], meals=SNACK, measures=[('colher de sopa', 20)], portion=(20, 30, 90), step=5, look=('scoop', '#FAF7EE', '#EDE6D3'), tags=['dairy', 'lactose']),
    'iogurte': dict(zone='tigela', roles=['protein_light', 'dairy_drink'], meals=SNACK, measures=[('pote', 170), ('colher de sopa', 20)], portion=(100, 170, 340), step=10, look=('scoop', '#FBF8F1', '#EFE8D6'), tags=['dairy', 'lactose']),
    'leite': dict(zone='copo', roles=['dairy_drink'], meals=SNACK, measures=[('copo', 200), ('xícara', 150)], portion=(100, 200, 400), step=10, look=('liquid', '#FFFFFF', '#F2EFE6'), tags=['dairy', 'lactose']),
    'fruta': dict(zone='fruta', roles=['fruit'], meals=['cafe', 'lanche', 'ceia'], measures=[('unidade', 100)], portion=(60, 120, 300), step=10, look=('fruit_round', '#E74C3C', '#C0392B')),
    'folha': dict(zone='salada', roles=['veg_raw'], meals=LUNCH, measures=[('prato de sobremesa', 30), ('folhas (1 xícara)', 20)], portion=(15, 40, 120), step=5, look=('leaves', '#7CB342', '#558B2F')),
    'cru': dict(zone='salada', roles=['veg_raw'], meals=LUNCH, measures=[('colher de sopa', 20), ('unidade média', 100)], portion=(20, 60, 200), step=10, look=('slices', '#E53935', '#FFCDD2')),
    'cozido': dict(zone='legume', roles=['veg_cooked'], meals=LUNCH, measures=[('colher de sopa', 25), ('colher de servir', 50)], portion=(30, 80, 250), step=10, look=('florets', '#2E7D32', '#1B5E20')),
    'gordura': dict(zone='extra', roles=['fat_add'], meals=LUNCH, measures=[('colher de chá', 4), ('colher de sopa', 12)], portion=(0, 5, 15), step=1, look=('drizzle', '#C9B037', '#A68E1F')),
    'oleaginosa': dict(zone='extra', roles=['fat_food'], meals=['cafe', 'lanche', 'ceia'], measures=[('punhado', 15), ('colher de sopa', 10)], portion=(5, 15, 40), step=5, look=('nuts', '#C68E4E', '#9A6A33')),
    'cereal': dict(zone='tigela', roles=['cereal'], meals=['cafe', 'lanche', 'ceia'], measures=[('colher de sopa', 15)], portion=(10, 30, 80), step=5, look=('oats', '#E3D3B0', '#C9B58A')),
    'doce': dict(zone='extra', roles=['sweet'], meals=SNACK, measures=[('porção', 20)], portion=(5, 20, 80), step=5, look=('scoop', '#8B4A2B', '#6B3420')),
    'bebida': dict(zone='copo', roles=['drink'], meals=ALL, measures=[('copo', 200), ('xícara', 150), ('lata', 350)], portion=(50, 200, 500), step=10, look=('liquid', '#6F4E37', '#4A3325')),
    'preparo': dict(zone='proteina', roles=['mixed'], meals=LUNCH, measures=[('colher de servir', 60), ('porção', 150)], portion=(60, 150, 400), step=10, look=('sauce', '#D99A5B', '#B5733A')),
    'salgado': dict(zone='extra', roles=['mixed'], meals=['lanche'], measures=[('unidade', 80)], unit=('unidade', 80), portion=(40, 80, 240), step=40, look=('bread_roll', '#D4893F', '#B06A28'), tags=['gluten', 'processado', 'frito']),
    'suplemento': dict(zone='copo', roles=['protein_light'], meals=SNACK, measures=[('dose (scoop)', 30)], portion=(15, 30, 60), step=5, look=('liquid', '#E8DCC8', '#CDBA99'), tags=['dairy', 'suplemento']),
}

FOODS = []
IDS = set()


def macros_from(src):
    """src: int (id TACO) | dict(k,p,c,f,fib,src,ref) | ('calc', taco_id, fator) (divide pelo fator de cocção)."""
    if isinstance(src, int):
        t = TACO[src]
        if t['kcal'] == 0 and t['p'] == 0 and t['c'] == 0 and t['f'] == 0:
            raise SystemExit(f'TACO {src} sem valores: {t["name"]}')
        return dict(kcal=t['kcal'], p=t['p'], c=t['c'], f=t['f'], fib=t['fib']), 'taco', src, t['name']
    if isinstance(src, tuple) and src[0] == 'calc':
        _, tid, factor = src
        t = TACO[tid]
        return dict(kcal=t['kcal'] / factor, p=t['p'] / factor, c=t['c'] / factor, f=t['f'] / factor, fib=t['fib'] / factor), 'calc', tid, f'{t["name"]} ÷ {factor} (fator de cocção)'
    d = dict(src)
    s = d.pop('src', 'rotulo')
    ref = d.pop('ref', None)
    return dict(kcal=d['k'], p=d['p'], c=d['c'], f=d['f'], fib=d.get('fib', 0)), s, None, ref


def r1(v):
    return round(v + 1e-9, 1)


def F(id, src, name, kind, pop=0.5, auto=True, buy=None, raw=None, factor=None, alias=None, **kw):
    """Define um alimento.
    buy: id do item de mercado. raw: id TACO do item cru (calcula o fator pelo kcal).
    factor: gramas do item de mercado por grama consumida (sobrepõe o cálculo).
    """
    assert id not in IDS, id
    IDS.add(id)
    base = dict(KINDS[kind])
    m, source, taco_id, ref = macros_from(src)
    tags = list(base.get('tags', [])) + list(kw.pop('tags', []))
    for t in kw.pop('notags', []):
        if t in tags:
            tags.remove(t)
    look = kw.pop('look', None) or base['look']
    if isinstance(look, str):
        look = (base['look'][0], look, base['look'][2])
    entry = {
        'id': id,
        'name': name,
        'kind': kind,
        'zone': kw.pop('zone', base['zone']),
        'roles': kw.pop('roles', base['roles']),
        'meals': kw.pop('meals', base['meals']),
        'per100': {k: r1(v) for k, v in m.items()},
        'measures': [{'label': l, 'g': g} for l, g in kw.pop('measures', base['measures'])],
        'portion': list(kw.pop('portion', base['portion'])),
        'step': kw.pop('step', base['step']),
        'tags': sorted(set(tags)),
        'pop': pop,
        'auto': auto,
        'source': source,
        'look': {'shape': look[0], 'color': look[1], 'accent': look[2]},
    }
    unit = kw.pop('unit', base.get('unit'))
    unit_step = kw.pop('unit_step', 1)
    if unit:
        entry['unit'] = {'label': unit[0], 'g': unit[1]}
        entry['step'] = round(unit[1] * unit_step, 2)
        entry['portion'][0] = max(entry['portion'][0], entry['step'])
        entry['portion'][1] = max(entry['portion'][1], entry['portion'][0])
    if taco_id:
        entry['tacoId'] = taco_id
    if ref:
        entry['ref'] = ref
    if alias:
        entry['aliases'] = alias if isinstance(alias, list) else [alias]
    if buy:
        if factor is None:
            if raw is not None:
                factor = m['kcal'] / TACO[raw]['kcal']
            else:
                factor = 1.0
        entry['market'] = {'id': buy, 'factor': round(factor, 3)}
        assert buy in MARKET, buy
    if kw:
        raise SystemExit(f'Campos desconhecidos em {id}: {kw}')
    FOODS.append(entry)


# ======================== CEREAIS, MASSAS E TUBÉRCULOS ========================
F('arroz-branco', 3, 'Arroz branco cozido', 'arroz', pop=1.0, buy='arroz-branco', raw=4, alias=['arroz', 'arroz tipo 1'])
F('arroz-integral', 1, 'Arroz integral cozido', 'arroz', pop=0.7, buy='arroz-integral', raw=2, look='#D9C7A3')
F('macarrao', ('calc', 40, 2.4), 'Macarrão cozido', 'massa', pop=0.8, buy='macarrao', factor=1 / 2.4, alias=['espaguete', 'massa', 'macarrao'])
F('macarrao-integral', {'k': 149, 'p': 6.0, 'c': 30.1, 'f': 1.7, 'fib': 3.9, 'src': 'usda', 'ref': 'Whole-wheat spaghetti, cooked'}, 'Macarrão integral cozido', 'massa', pop=0.5, buy='macarrao-integral', factor=0.42, look='#C9A066')
F('nhoque', 136, 'Nhoque de batata', 'massa', pop=0.2, auto=False, buy='preparados')
F('polenta', 62, 'Polenta cozida', 'tuberculo', pop=0.3, buy='fuba', factor=103 / 353, look=('mash', '#F2C94C', '#E0A82E'), tags=[], meals=LUNCH)
F('batata-doce', 88, 'Batata-doce cozida', 'tuberculo', pop=0.95, buy='batata-doce', raw=89, look='#E9A15B', alias=['batata doce'])
F('batata', 91, 'Batata cozida', 'tuberculo', pop=0.7, buy='batata', raw=92, look='#F1D98B', alias=['batata inglesa'])
F('pure-batata', {'k': 113, 'p': 1.9, 'c': 16.8, 'f': 4.2, 'fib': 1.5, 'src': 'usda', 'ref': 'Potatoes, mashed, home-prepared, whole milk and butter'}, 'Purê de batata', 'tuberculo', pop=0.5, buy='batata', factor=0.9, look=('mash', '#F6E3A1', '#E8CC78'), tags=['dairy', 'lactose'], meals=LUNCH)
F('batata-frita', 93, 'Batata frita', 'tuberculo', pop=0.4, auto=False, buy='batata', factor=1.6, look=('fries', '#F2C14E', '#D9982B'), tags=['frito'], meals=LUNCH + ['lanche'])
F('batata-saute', 94, 'Batata sauté', 'tuberculo', pop=0.3, auto=False, buy='batata', factor=1.0)
F('mandioca', 129, 'Mandioca cozida', 'tuberculo', pop=0.7, buy='mandioca', raw=130, look='#F3E6B5', alias=['aipim', 'macaxeira'])
F('mandioca-frita', 132, 'Mandioca frita', 'tuberculo', pop=0.3, auto=False, buy='mandioca', factor=1.0, look=('fries', '#F3DFA0', '#D9B85F'), tags=['frito'])
F('inhame', 102, 'Inhame (cará) cozido', 'tuberculo', pop=0.5, buy='inhame', raw=103, look='#E8E0D0', alias=['cara'])
F('mandioquinha', 86, 'Mandioquinha cozida', 'tuberculo', pop=0.3, buy='mandioquinha', raw=87, look='#F4D27A', alias=['batata baroa', 'batata salsa'])
F('cuscuz-milho', 533, 'Cuscuz de milho', 'cuscuz', pop=0.7, buy='flocao-milho', factor=113 / 353, alias=['cuscuz nordestino'])
F('cuscuz-paulista', 534, 'Cuscuz paulista', 'preparo', pop=0.2, auto=False, buy='preparados', look=('mash', '#E8B04B', '#C9372C'))
F('farofa', 131, 'Farofa temperada', 'cereal', pop=0.5, auto=False, buy='farofa-pronta', zone='extra', roles=['carb_base'], meals=LUNCH, measures=[('colher de sopa', 15)], portion=(10, 20, 60), look=('crumbs', '#E9C77B', '#C9A052'))
F('farinha-mandioca', 122, 'Farinha de mandioca', 'cereal', pop=0.3, auto=False, buy='farinha-mandioca', zone='extra', meals=LUNCH, look=('crumbs', '#F2E3BC', '#D9C690'))
F('milho-verde', 45, 'Milho verde (lata)', 'cozido', pop=0.5, buy='milho-lata', look=('kernels', '#F7D046', '#E0B62A'))
F('pipoca', 61, 'Pipoca', 'cereal', pop=0.3, auto=False, buy='biscoitos', zone='extra', meals=['lanche'], measures=[('xícara', 10), ('saco médio', 40)], look=('popcorn', '#FFF6D8', '#F0D48A'))

# ================================ PÃES E CAFÉ =================================
F('pao-frances', 53, 'Pão francês', 'pao', pop=1.0, buy='pao-frances', measures=[('unidade', 50)], unit=('unidade', 50), unit_step=0.5, look=('bread_roll', '#D9A45B', '#F3DFB8'), alias=['pao de sal', 'cacetinho', 'pao frances'])
F('pao-forma', {'k': 260, 'p': 8.6, 'c': 48.0, 'f': 3.4, 'fib': 2.3, 'src': 'rotulo'}, 'Pão de forma tradicional', 'pao', pop=0.8, buy='pao-forma')
F('pao-integral', 52, 'Pão de forma integral', 'pao', pop=0.8, buy='pao-integral', look=('bread_slice', '#B5803F', '#DDBA86'))
F('pao-aveia', 48, 'Pão de aveia (forma)', 'pao', pop=0.3, buy='pao-outros', look=('bread_slice', '#C99A5B', '#E8CFA0'))
F('pao-sovado', 54, 'Pão sovado (de leite)', 'pao', pop=0.2, auto=False, buy='pao-outros', measures=[('unidade', 50)], unit=('unidade', 50))
F('pao-milho', 51, 'Pão de milho (forma)', 'pao', pop=0.2, auto=False, buy='pao-outros')
F('torrada', 63, 'Torrada', 'pao', pop=0.3, auto=False, buy='pao-outros', measures=[('unidade', 10)], unit=('unidade', 10), portion=(10, 30, 60), step=10)
F('wrap', {'k': 300, 'p': 8.5, 'c': 50.0, 'f': 7.0, 'fib': 2.5, 'src': 'rotulo'}, 'Pão folha (wrap)', 'pao', pop=0.5, buy='wrap', measures=[('unidade', 40)], unit=('unidade', 40), portion=(40, 40, 120), look=('disc', '#EBD3A3', '#D7B677'), alias=['rap10', 'tortilha'])
F('tapioca', {'k': 240, 'p': 0.0, 'c': 60.0, 'f': 0.0, 'fib': 0.0, 'src': 'rotulo', 'ref': 'Goma de tapioca hidratada'}, 'Tapioca (goma)', 'pao', pop=0.8, buy='tapioca-goma', notags=['gluten'], measures=[('colher de sopa', 15), ('tapioca média (3 colheres)', 45)], unit=None, portion=(30, 60, 120), step=15, look=('disc', '#FAF8F2', '#EDE7D8'), alias=['goma'])
F('crepioca', {'k': 179, 'p': 8.1, 'c': 23.5, 'f': 5.6, 'fib': 0.0, 'src': 'calc', 'ref': '1 ovo (50 g) + 2 colheres de goma (30 g)'}, 'Crepioca (ovo + tapioca)', 'pao', pop=0.6, buy='tapioca-goma', factor=0.375, notags=['gluten'], tags=['egg'], roles=['bread', 'protein_light'], measures=[('unidade', 80)], unit=('unidade', 80), portion=(80, 80, 240), look=('disc', '#F6E7B5', '#E6C873'))
F('tapioca-manteiga', 551, 'Tapioca com manteiga', 'pao', pop=0.3, auto=False, buy='tapioca-goma', factor=0.8, notags=['gluten'], tags=['dairy', 'lactose'], measures=[('unidade', 70)], unit=('unidade', 70), look=('disc', '#FAF3DC', '#EFD98F'))
F('pao-de-queijo', 140, 'Pão de queijo', 'salgado', pop=0.6, auto=False, buy='pao-de-queijo', notags=['gluten', 'frito'], tags=['dairy', 'lactose', 'egg'], meals=['cafe', 'lanche'], measures=[('unidade pequena', 20), ('unidade média', 40)], unit=('unidade pequena', 20), portion=(20, 60, 160), look=('bread_roll', '#F2D58C', '#D9B25C'))
F('biscoito-cream-cracker', 13, 'Biscoito cream cracker', 'pao', pop=0.4, auto=False, buy='biscoitos', measures=[('unidade', 6)], unit=('unidade', 6), portion=(6, 24, 60), look=('cracker', '#E8C68A', '#C9A15C'))
F('biscoito-maisena', 8, 'Biscoito maisena', 'doce', pop=0.3, auto=False, buy='biscoitos', tags=['gluten'], measures=[('unidade', 5)], look=('cracker', '#EBC98E', '#C9A15C'))
F('biscoito-recheado', 9, 'Biscoito recheado de chocolate', 'doce', pop=0.4, auto=False, buy='biscoitos', tags=['gluten', 'processado'], measures=[('unidade', 15)], look=('cracker', '#4E342E', '#EFEBE9'))
F('bolo-chocolate', 16, 'Bolo de chocolate', 'doce', pop=0.3, auto=False, buy='bolo', tags=['gluten', 'egg', 'dairy', 'lactose'], measures=[('fatia', 60)], portion=(30, 60, 150), look=('cake', '#5D4037', '#3E2723'))
F('bolo-milho', 18, 'Bolo de milho', 'doce', pop=0.2, auto=False, buy='bolo', tags=['egg', 'dairy', 'lactose'], measures=[('fatia', 60)], portion=(30, 60, 150), look=('cake', '#F2C94C', '#D9A92B'))
F('cereal-matinal', 25, 'Cereal matinal de milho', 'cereal', pop=0.3, buy='cereal-matinal', measures=[('xícara', 30)], look=('flakes', '#F2B544', '#D9962B'))
F('granola', {'k': 420, 'p': 9.0, 'c': 68.0, 'f': 13.0, 'fib': 7.0, 'src': 'rotulo'}, 'Granola', 'cereal', pop=0.6, buy='granola', tags=['gluten'], look=('oats', '#C9935A', '#A87035'))
F('aveia', 7, 'Aveia em flocos', 'cereal', pop=0.9, buy='aveia', tags=['gluten'], alias=['aveia'])
F('chia', {'k': 486, 'p': 16.5, 'c': 42.1, 'f': 30.7, 'fib': 34.4, 'src': 'usda', 'ref': 'Seeds, chia seeds, dried'}, 'Chia (semente)', 'cereal', pop=0.4, buy='chia', roles=['cereal', 'fat_food'], measures=[('colher de sopa', 10)], portion=(5, 10, 30), look=('seeds', '#5F6368', '#BDBDBD'))
F('linhaca', 594, 'Linhaça (semente)', 'cereal', pop=0.3, buy='linhaca', roles=['cereal', 'fat_food'], measures=[('colher de sopa', 10)], portion=(5, 10, 30), look=('seeds', '#8D6E63', '#5D4037'))

# ================================ LEGUMINOSAS =================================
F('feijao-carioca', 561, 'Feijão carioca cozido', 'feijao', pop=1.0, buy='feijao-carioca', raw=562, alias=['feijao'])
F('feijao-preto', 567, 'Feijão preto cozido', 'feijao', pop=0.8, buy='feijao-preto', raw=568, look=('beans', '#2E2523', '#4A3A35'))
F('feijao-fradinho', 563, 'Feijão fradinho cozido', 'feijao', pop=0.2, buy='feijao-fradinho', raw=564, look=('beans', '#E8D9B8', '#5E3B26'))
F('lentilha', 577, 'Lentilha cozida', 'feijao', pop=0.5, buy='lentilha', raw=578, look=('beans', '#9C6B3E', '#7A522D'))
F('grao-de-bico', {'k': 164, 'p': 8.9, 'c': 27.4, 'f': 2.6, 'fib': 7.6, 'src': 'usda', 'ref': 'Chickpeas, mature seeds, cooked, boiled'}, 'Grão-de-bico cozido', 'feijao', pop=0.5, buy='grao-de-bico', factor=164 / 355, look=('beans', '#E3C28F', '#C9A26A'), alias=['grao de bico'])
F('ervilha', 560, 'Ervilha (lata)', 'cozido', pop=0.4, buy='ervilha-lata', look=('kernels', '#8BC34A', '#689F38'))
F('feijoada', 540, 'Feijoada', 'feijao', pop=0.5, auto=False, buy='preparados', tags=['meat'], look=('beans', '#2E2523', '#7A3E2B'))
F('feijao-tropeiro', 539, 'Feijão tropeiro', 'feijao', pop=0.4, auto=False, buy='preparados', tags=['meat', 'egg'], look=('beans', '#B07A45', '#E9C77B'))
F('baiao-de-dois', 527, 'Baião de dois', 'arroz', pop=0.3, auto=False, buy='preparados', roles=['carb_base', 'legume'], tags=['dairy', 'lactose'], look=('grains', '#E8D9B8', '#8B5A3C'))
F('tofu', 584, 'Tofu', 'carne', pop=0.3, buy='tofu', notags=['meat'], tags=['vegan'], meals=ALL, measures=[('fatia', 30), ('cubos (1/2 xícara)', 80)], look=('cubes', '#F5F1E6', '#E6DFCC'))
F('pts', {'k': 110, 'p': 16.6, 'c': 10.0, 'f': 0.3, 'fib': 4.0, 'src': 'rotulo', 'ref': 'PTS hidratada (1 parte seca : 2 de água)'}, 'Proteína de soja (PTS) hidratada', 'carne', pop=0.3, buy='pts', factor=0.33, notags=['meat'], tags=['vegan'], look=('mince', '#B08158', '#8A5E3B'), alias=['soja texturizada', 'carne de soja'])
F('bebida-soja', 582, 'Bebida de soja', 'leite', pop=0.3, buy='bebida-soja', notags=['dairy', 'lactose'], tags=['vegan'], look=('liquid', '#F5EBD5', '#E0D1AE'), alias=['leite de soja'])

# =============================== CARNES BOVINAS ===============================
F('patinho', 377, 'Patinho grelhado', 'carne', pop=0.85, buy='patinho', raw=376, alias=['bife'])
F('patinho-moido', 377, 'Carne moída de patinho', 'carne', pop=0.85, buy='patinho-moido', raw=376, look=('mince', '#6E3A28', '#8C4E36'), alias=['carne moida', 'moida'])
F('acem-moido', 326, 'Carne moída de acém', 'carne', pop=0.5, buy='acem-moido', raw=327, look=('mince', '#6E3A28', '#8C4E36'))
F('acem', 328, 'Acém cozido (sem gordura)', 'carne', pop=0.3, buy='acem', raw=329, look=('chunks', '#7A3E2B', '#5C2E20'), alias=['carne de panela'])
F('alcatra', 370, 'Alcatra grelhada', 'carne', pop=0.6, buy='alcatra', raw=369)
F('contra-file', 346, 'Contrafilé grelhado (sem gordura)', 'carne', pop=0.55, buy='contra-file', raw=345)
F('coxao-mole', 351, 'Coxão mole cozido', 'carne', pop=0.35, buy='coxao-mole', raw=352, look=('chunks', '#7A3E2B', '#5C2E20'))
F('musculo', 371, 'Músculo cozido', 'carne', pop=0.35, buy='musculo', raw=372, look=('chunks', '#7A3E2B', '#5C2E20'))
F('file-mignon', 358, 'Filé mignon grelhado', 'carne', pop=0.35, buy='file-mignon', raw=357)
F('maminha', 368, 'Maminha grelhada', 'carne', pop=0.35, buy='maminha', raw=367)
F('lagarto', 363, 'Lagarto cozido', 'carne', pop=0.25, buy='lagarto', raw=364)
F('fraldinha', 361, 'Fraldinha cozida', 'carne', pop=0.25, auto=False, buy='fraldinha', raw=362)
F('picanha', 381, 'Picanha grelhada', 'carne', pop=0.35, auto=False, buy='picanha', raw=380)
F('picanha-magra', 383, 'Picanha grelhada (sem gordura)', 'carne', pop=0.3, buy='picanha', raw=382)
F('costela', 347, 'Costela bovina assada', 'carne', pop=0.3, auto=False, buy='costela', raw=348, factor=1.6)
F('carne-seca', 384, 'Carne seca cozida', 'carne', pop=0.3, buy='carne-seca', factor=1.0, look=('mince', '#8C4A33', '#5C2E20'))
F('figado', 356, 'Fígado bovino grelhado', 'carne', pop=0.15, buy='figado', raw=355, look=('steak', '#5A2320', '#7A3330'))
F('hamburguer', 417, 'Hambúrguer bovino grelhado', 'carne', pop=0.4, auto=False, buy='hamburguer', factor=1.2, tags=['processado'], measures=[('unidade', 56)], unit=('unidade', 56), look=('patty', '#6E3A28', '#4A2618'))
F('almondega', 331, 'Almôndega', 'carne', pop=0.3, auto=False, buy='preparados', tags=['gluten'], measures=[('unidade', 30)], look=('meatball', '#7A3E2B', '#5C2E20'))
F('bife-milanesa', 340, 'Bife à milanesa', 'carne', pop=0.3, auto=False, buy='contra-file', factor=0.9, tags=['gluten', 'egg', 'frito'], look=('steak', '#C98A3E', '#A86A28'))
F('estrogonofe-carne', 537, 'Estrogonofe de carne', 'preparo', pop=0.5, auto=False, buy='preparados', tags=['meat', 'dairy', 'lactose'], look=('sauce', '#B5733A', '#7A3E2B'))
F('carne-panela', 553, 'Vaca atolada', 'preparo', pop=0.2, auto=False, buy='preparados', tags=['meat'])
F('bife-a-cavalo', 529, 'Bife a cavalo', 'carne', pop=0.2, auto=False, buy='contra-file', factor=1.0, tags=['egg'])
F('macarrao-bolonhesa', 542, 'Macarrão à bolonhesa', 'preparo', pop=0.5, auto=False, buy='preparados', zone='base', tags=['meat', 'gluten'], look=('pasta', '#E9B565', '#B5452E'))
F('lasanha', {'k': 150, 'p': 8.5, 'c': 14.0, 'f': 6.5, 'fib': 1.2, 'src': 'usda', 'ref': 'Lasagna with meat, homemade'}, 'Lasanha à bolonhesa', 'preparo', pop=0.4, auto=False, buy='preparados', zone='base', tags=['meat', 'gluten', 'dairy', 'lactose'], measures=[('pedaço médio', 200)], look=('lasagna', '#E2A548', '#B5452E'))
F('arroz-carreteiro', 526, 'Arroz carreteiro', 'arroz', pop=0.2, auto=False, buy='preparados', tags=['meat'], look=('grains', '#E8D9B8', '#8C4A33'))
F('escondidinho', {'k': 140, 'p': 9.0, 'c': 13.0, 'f': 5.5, 'fib': 1.0, 'src': 'calc', 'ref': 'Mandioca + carne seca + queijo (receita média)'}, 'Escondidinho de carne seca', 'preparo', pop=0.2, auto=False, buy='preparados', zone='base', tags=['meat', 'dairy', 'lactose'], look=('mash', '#F3E6B5', '#E0B65B'))

# =================================== AVES ====================================
F('frango-grelhado', 410, 'Peito de frango grelhado', 'frango', pop=1.0, buy='peito-frango', raw=409, alias=['frango', 'file de frango', 'peito de frango'])
F('frango-desfiado', 408, 'Frango desfiado (peito cozido)', 'frango', pop=0.8, buy='peito-frango', raw=409, meals=ALL, look=('shredded', '#E8C99C', '#C9A270'), alias=['frango cozido'])
F('frango-coxa', 398, 'Coxa de frango sem pele', 'frango', pop=0.45, buy='coxa-frango', raw=399, factor=1.35 * 167 / 120, look=('drumstick', '#D9A066', '#A86F35'))
F('frango-sobrecoxa', 413, 'Sobrecoxa de frango assada (sem pele)', 'frango', pop=0.5, buy='sobrecoxa', raw=414, factor=1.3 * 233 / 162, look=('drumstick', '#D9A066', '#A86F35'))
F('frango-assado', 403, 'Frango assado (sem pele)', 'frango', pop=0.6, buy='frango-inteiro', factor=1.5 * 187 / 129, look=('drumstick', '#D99A55', '#A86F35'))
F('frango-com-pele', 406, 'Frango assado com pele', 'frango', pop=0.3, auto=False, buy='frango-inteiro', factor=1.5 * 212 / 149, look=('drumstick', '#C98540', '#9A5F25'))
F('frango-milanesa', 401, 'Filé de frango à milanesa', 'frango', pop=0.4, auto=False, buy='peito-frango', factor=0.9, tags=['gluten', 'egg', 'frito'], look=('fillet', '#D9A04A', '#B5792B'))
F('estrogonofe-frango', 538, 'Estrogonofe de frango', 'preparo', pop=0.6, auto=False, buy='preparados', tags=['meat', 'dairy', 'lactose'], look=('sauce', '#E3A866', '#C98A4A'))
F('salpicao', 547, 'Salpicão de frango', 'preparo', pop=0.3, auto=False, buy='preparados', zone='salada', tags=['meat'], look=('mixed_salad', '#F3E3B5', '#F57C00'))
F('peru', 425, 'Peru assado', 'frango', pop=0.15, auto=False, buy='frios-outros', factor=1.3)
F('coracao-frango', 395, 'Coração de frango', 'frango', pop=0.25, auto=False, buy='peito-frango', factor=1.0, look=('meatball', '#7A2E2B', '#5C1E1C'))
F('coxinha', 386, 'Coxinha de frango', 'salgado', pop=0.5, auto=False, buy='salgados', tags=['meat'])
F('linguica-frango', 420, 'Linguiça de frango grelhada', 'suino', pop=0.3, auto=False, buy='linguica', factor=1.1, tags=['processado'], look=('sausage', '#C98B6B', '#A86A4A'))

# =================================== PEIXES ==================================
F('tilapia', {'k': 128, 'p': 26.2, 'c': 0.0, 'f': 2.7, 'fib': 0.0, 'src': 'usda', 'ref': 'Fish, tilapia, cooked, dry heat'}, 'Tilápia grelhada', 'peixe', pop=0.8, buy='tilapia', factor=1.3, alias=['peixe'])
F('merluza', 301, 'Merluza assada', 'peixe', pop=0.4, buy='merluza', raw=302)
F('salmao', 317, 'Salmão grelhado', 'peixe', pop=0.45, buy='salmao', raw=316, look=('fish', '#F28A5D', '#F7C2A5'))
F('sardinha', 318, 'Sardinha assada', 'peixe', pop=0.25, buy='sardinha', raw=321, factor=1.6 * 164 / 114, look=('fish', '#9EA7AD', '#C9D1D6'))
F('sardinha-lata', 319, 'Sardinha em lata (óleo)', 'peixe', pop=0.45, buy='sardinha-lata', meals=ALL, measures=[('lata (drenada)', 85), ('unidade', 20)], look=('fish', '#9EA7AD', '#C9D1D6'))
F('atum-oleo', 277, 'Atum em lata (óleo)', 'peixe', pop=0.45, buy='atum-lata', meals=ALL, measures=[('lata (drenada)', 120), ('colher de sopa', 20)], look=('flakes_fish', '#D9B08C', '#B5875F'))
F('atum-agua', {'k': 108, 'p': 24.0, 'c': 0.0, 'f': 1.0, 'fib': 0.0, 'src': 'rotulo'}, 'Atum em lata (água)', 'peixe', pop=0.65, buy='atum-lata', meals=ALL, measures=[('lata (drenada)', 120), ('colher de sopa', 20)], look=('flakes_fish', '#E3C4A5', '#C29E7A'), alias=['atum'])
F('corvina', 293, 'Corvina assada', 'peixe', pop=0.15, buy='peixe-outros', factor=1.4)
F('pintado', 313, 'Pintado grelhado', 'peixe', pop=0.15, buy='peixe-outros', factor=1.6)
F('cacao', 282, 'Cação cozido', 'peixe', pop=0.15, buy='peixe-outros', factor=1.4)
F('abadejo', 276, 'Abadejo grelhado', 'peixe', pop=0.15, buy='peixe-outros', factor=2.0)
F('camarao', 284, 'Camarão cozido', 'peixe', pop=0.3, buy='camarao', raw=285, look=('shrimp', '#F7A072', '#F4C3A0'))
F('bacalhau', 280, 'Bacalhau refogado', 'peixe', pop=0.15, auto=False, buy='bacalhau', factor=0.9)
F('peixe-frito', 306, 'Peixe empanado frito', 'peixe', pop=0.35, auto=False, buy='peixe-outros', factor=1.0, tags=['gluten', 'frito'], look=('fish', '#D9A04A', '#B5792B'))
F('camarao-baiana', 531, 'Camarão à baiana', 'preparo', pop=0.15, auto=False, buy='preparados', tags=['fish'])

# =================================== SUÍNOS ==================================
F('lombo', 432, 'Lombo suíno assado', 'suino', pop=0.45, buy='lombo', raw=433)
F('pernil', 435, 'Pernil suíno assado', 'suino', pop=0.3, buy='pernil', raw=436)
F('bisteca', 429, 'Bisteca suína grelhada', 'suino', pop=0.3, auto=False, buy='bisteca', raw=427, factor=1.3 * 280 / 164)
F('linguica-porco', 423, 'Linguiça suína grelhada', 'suino', pop=0.35, auto=False, buy='linguica', factor=1.2, tags=['processado'], look=('sausage', '#B5603F', '#8C4329'))
F('bacon', 445, 'Bacon frito', 'suino', pop=0.3, auto=False, buy='frios-outros', factor=2.0, tags=['processado', 'frito'], measures=[('fatia', 10)], portion=(10, 20, 60), look=('bacon', '#C0392B', '#F5CBA7'))
F('presunto', 439, 'Presunto', 'frios', pop=0.5, buy='presunto')
F('peito-peru', {'k': 100, 'p': 18.0, 'c': 3.0, 'f': 1.5, 'fib': 0.0, 'src': 'rotulo'}, 'Peito de peru fatiado', 'frios', pop=0.6, buy='peito-peru', look=('cheese', '#F7CFC0', '#EDB4A0'))
F('mortadela', 424, 'Mortadela', 'frios', pop=0.3, auto=False, buy='frios-outros')
F('salame', 443, 'Salame', 'frios', pop=0.2, auto=False, buy='frios-outros', look=('cheese', '#B03A2E', '#F2D7D5'))
F('apresuntado', 323, 'Apresuntado', 'frios', pop=0.2, auto=False, buy='frios-outros')

# ==================================== OVOS ===================================
F('ovo-cozido', 488, 'Ovo cozido', 'ovo', pop=1.0, buy='ovos', alias=['ovo'])
F('ovo-frito', 490, 'Ovo frito', 'ovo', pop=0.7, buy='ovos', factor=0.95, look=('egg_fried', '#FFFFFF', '#F6B91C'))
F('ovo-mexido', {'k': 165, 'p': 12.6, 'c': 1.6, 'f': 11.6, 'fib': 0.0, 'src': 'calc', 'ref': 'Ovo inteiro cru (TACO) + 3% de óleo'}, 'Ovo mexido', 'ovo', pop=0.8, buy='ovos', factor=0.97, look=('scramble', '#FFE082', '#FFC107'))
F('omelete', 484, 'Omelete de queijo', 'ovo', pop=0.4, buy='ovos', factor=0.6, tags=['dairy', 'lactose'], measures=[('unidade (2 ovos)', 120)], unit=('unidade', 60), portion=(60, 120, 240), step=60, look=('omelet', '#FFE38A', '#F6C744'))
F('clara', 486, 'Clara de ovo cozida', 'ovo', pop=0.35, buy='ovos', factor=1.5, measures=[('unidade', 33)], unit=('unidade', 33), portion=(33, 99, 264), step=33, look=('egg_white', '#FFFFFF', '#F1F1F1'))
F('ovo-codorna', 485, 'Ovo de codorna', 'ovo', pop=0.2, buy='ovo-codorna', measures=[('unidade', 10)], unit=('unidade', 10), portion=(30, 50, 100), step=10, look=('egg', '#F5EEE6', '#F6B91C'))

# ================================ LATICÍNIOS =================================
F('leite-integral', {'k': 59, 'p': 3.0, 'c': 4.5, 'f': 3.2, 'fib': 0.0, 'src': 'rotulo'}, 'Leite integral', 'leite', pop=0.8, buy='leite', alias=['leite'])
F('leite-desnatado', {'k': 35, 'p': 3.2, 'c': 5.0, 'f': 0.1, 'fib': 0.0, 'src': 'rotulo'}, 'Leite desnatado', 'leite', pop=0.6, buy='leite-desnatado')
F('leite-sem-lactose', {'k': 45, 'p': 3.1, 'c': 4.8, 'f': 1.5, 'fib': 0.0, 'src': 'rotulo', 'ref': 'Semidesnatado zero lactose'}, 'Leite sem lactose (semidesnatado)', 'leite', pop=0.4, buy='leite-sem-lactose', notags=['lactose'])
F('leite-po', 459, 'Leite em pó integral', 'cereal', pop=0.3, buy='leite-po', roles=['dairy_drink'], tags=['dairy', 'lactose'], look=('powder', '#FFFFFF', '#EFEFEF'))
F('iogurte-natural', 448, 'Iogurte natural integral', 'iogurte', pop=0.7, buy='iogurte-natural', alias=['iogurte'])
F('iogurte-desnatado', 449, 'Iogurte natural desnatado', 'iogurte', pop=0.5, buy='iogurte-natural')
F('iogurte-grego', {'k': 100, 'p': 7.0, 'c': 5.0, 'f': 5.5, 'fib': 0.0, 'src': 'rotulo', 'ref': 'Iogurte grego natural sem açúcar (média)'}, 'Iogurte grego natural', 'iogurte', pop=0.5, buy='iogurte-grego', measures=[('pote', 100), ('colher de sopa', 20)])
F('iogurte-proteico', {'k': 62, 'p': 9.6, 'c': 5.0, 'f': 0.4, 'fib': 0.0, 'src': 'rotulo', 'ref': 'Iogurte proteico zero gordura (média)'}, 'Iogurte proteico', 'iogurte', pop=0.5, buy='iogurte-proteico', measures=[('pote', 250), ('copo', 170)])
F('iogurte-morango', 451, 'Iogurte sabor morango', 'iogurte', pop=0.3, auto=False, buy='iogurte-natural', look=('scoop', '#F8BBD0', '#F48FB1'))
F('queijo-minas', 461, 'Queijo minas frescal', 'queijo', pop=0.7, buy='queijo-minas', measures=[('fatia média', 30)], unit=('fatia média', 30), look=('cheese', '#FBF6E6', '#EEE4C5'), alias=['queijo branco'])
F('mussarela', 463, 'Queijo mussarela', 'queijo', pop=0.7, buy='mussarela', measures=[('fatia', 15)], unit=('fatia', 15), alias=['queijo', 'muçarela'])
F('queijo-prato', 467, 'Queijo prato', 'queijo', pop=0.4, buy='queijo-prato', measures=[('fatia', 15)], unit=('fatia', 15), look=('cheese', '#F6D365', '#E9BD3F'))
F('ricota', 469, 'Ricota', 'queijo', pop=0.4, buy='ricota', measures=[('fatia', 30), ('colher de sopa', 20)], unit=None, look=('cheese', '#FFFFFF', '#F1EEE6'))
F('cottage', {'k': 98, 'p': 11.1, 'c': 3.4, 'f': 4.3, 'fib': 0.0, 'src': 'usda', 'ref': 'Cheese, cottage, creamed'}, 'Queijo cottage', 'cremoso', pop=0.55, buy='cottage', measures=[('colher de sopa', 30)])
F('requeijao', 468, 'Requeijão cremoso', 'cremoso', pop=0.6, buy='requeijao')
F('requeijao-light', {'k': 180, 'p': 11.0, 'c': 3.5, 'f': 13.5, 'fib': 0.0, 'src': 'rotulo'}, 'Requeijão light', 'cremoso', pop=0.45, buy='requeijao')
F('parmesao', 464, 'Queijo parmesão ralado', 'queijo', pop=0.3, buy='parmesao', zone='extra', meals=LUNCH, measures=[('colher de sopa', 5)], unit=None, portion=(5, 10, 30), step=5, look=('crumbs', '#F7E7A1', '#E3C96B'))
F('creme-de-leite', 447, 'Creme de leite', 'cremoso', pop=0.2, auto=False, buy='creme-leite', roles=['fat_add'])
F('leite-condensado', 453, 'Leite condensado', 'doce', pop=0.2, auto=False, buy='doces', tags=['dairy', 'lactose'])
F('whey', {'k': 390, 'p': 78.0, 'c': 8.0, 'f': 6.0, 'fib': 0.0, 'src': 'rotulo', 'ref': 'Whey protein concentrado (média de rótulos)'}, 'Whey protein', 'suplemento', pop=0.7, buy='whey', tags=['lactose'], alias=['whey', 'proteina em po'])
F('barra-proteina', {'k': 380, 'p': 33.0, 'c': 37.0, 'f': 12.0, 'fib': 5.0, 'src': 'rotulo'}, 'Barra de proteína', 'suplemento', pop=0.4, auto=False, buy='barra-proteina', zone='extra', notags=['dairy'], tags=['processado', 'dairy'], measures=[('unidade', 45)], unit=('unidade', 45), portion=(45, 45, 90), look=('bar', '#8D6E63', '#5D4037'))

# ================================== FRUTAS ===================================
def fruta(id, src, name, pop, buy, unit, factor, color, accent=None, shape='fruit_round', **kw):
    F(id, src, name, 'fruta', pop=pop, buy=buy, factor=factor, measures=[unit] + kw.pop('more', []),
      unit=unit, unit_step=kw.pop('unit_step', 0.5), look=(shape, color, accent or color), **kw)


fruta('banana', 182, 'Banana prata', 1.0, 'banana', ('unidade', 70), 1.5, '#F7D154', '#C9A227', 'banana', alias=['banana'], meals=['cafe', 'lanche', 'ceia', 'almoco'])
fruta('banana-nanica', 179, 'Banana nanica', 0.6, 'banana', ('unidade', 100), 1.5, '#F5D547', '#C9A227', 'banana', alias=['banana d agua'])
fruta('maca', 222, 'Maçã', 0.9, 'maca', ('unidade média', 130), 1.15, '#D7263D', '#A11D2E')
fruta('laranja', 214, 'Laranja', 0.7, 'laranja', ('unidade média', 140), 1.5, '#F7931E', '#E07B0A')
fruta('mamao', 226, 'Mamão papaia', 0.7, 'mamao', ('unidade', 300), 1.4, '#F28C28', '#2E7D32', 'wedge')
fruta('mamao-formosa', 225, 'Mamão formosa', 0.35, 'mamao-formosa', ('fatia média', 170), 1.4, '#F2802B', '#2E7D32', 'wedge')
fruta('manga', 231, 'Manga', 0.5, 'manga', ('unidade', 280), 1.5, '#FFB627', '#E58E1A', 'wedge')
fruta('abacaxi', 164, 'Abacaxi', 0.6, 'abacaxi', ('fatia', 75), 2.0, '#F6C945', '#E0A82E', 'wedge')
fruta('melancia', 235, 'Melancia', 0.5, 'melancia', ('fatia', 200), 1.8, '#F25C54', '#2E7D32', 'wedge')
fruta('melao', 236, 'Melão', 0.4, 'melao', ('fatia', 100), 1.6, '#F6E7A8', '#B6C96A', 'wedge')
fruta('morango', 239, 'Morango', 0.6, 'morango', ('xícara', 150), 1.05, '#E0245E', '#2E7D32', 'berries', more=[('unidade', 12)], unit_step=0.5)
fruta('uva', 256, 'Uva', 0.5, 'uva', ('cacho pequeno', 100), 1.1, '#7B2D6B', '#5A1F4E', 'berries')
fruta('kiwi', 207, 'Kiwi', 0.4, 'kiwi', ('unidade', 75), 1.1, '#8DB255', '#5D4037')
fruta('pera', 243, 'Pera', 0.4, 'pera', ('unidade', 130), 1.1, '#C6D46B', '#9DAA45')
fruta('goiaba', 200, 'Goiaba', 0.35, 'goiaba', ('unidade', 150), 1.1, '#F28B82', '#9CCC65')
fruta('abacate', 163, 'Abacate', 0.5, 'abacate', ('colher de sopa', 30), 1.5, '#7BA05B', '#C5E1A5', roles=['fruit', 'fat_food'], more=[('1/4 de unidade', 100)], unit_step=1)
fruta('tangerina', 251, 'Tangerina (poncã)', 0.5, 'tangerina', ('unidade', 100), 1.4, '#F79A1E', '#E07B0A', alias=['mexerica', 'bergamota'])
fruta('acerola', 169, 'Acerola', 0.2, 'acerola', ('unidade', 12), 1.1, '#D62828', '#A11D2E', 'berries', unit_step=1)
fruta('maracuja', 232, 'Maracujá (polpa)', 0.2, 'maracuja', ('unidade (polpa)', 45), 3.3, '#F4D35E', '#7B2D6B')
fruta('ameixa', 172, 'Ameixa', 0.2, 'frutas-outras', ('unidade', 40), 1.1, '#6A1B4D', '#4A1236', unit_step=1)
fruta('caqui', 189, 'Caqui', 0.2, 'frutas-outras', ('unidade', 110), 1.1, '#F57F17', '#E65100')
fruta('pessego', 244, 'Pêssego', 0.2, 'frutas-outras', ('unidade', 110), 1.1, '#F8A978', '#E57373')
fruta('jabuticaba', 203, 'Jabuticaba', 0.1, 'frutas-outras', ('xícara', 100), 1.6, '#2B1B2E', '#4A3550', 'berries', unit_step=1)
fruta('caju', 186, 'Caju', 0.1, 'frutas-outras', ('unidade', 100), 1.1, '#F4511E', '#FBC02D', unit_step=1)
fruta('pitanga', 247, 'Pitanga', 0.1, 'frutas-outras', ('xícara', 100), 1.2, '#E53935', '#B71C1C', 'berries', unit_step=1)
fruta('carambola', 190, 'Carambola', 0.1, 'frutas-outras', ('unidade', 100), 1.0, '#F2D43D', '#C9AE1F', unit_step=1)
fruta('pinha', 246, 'Pinha (fruta-do-conde)', 0.1, 'frutas-outras', ('unidade (polpa)', 100), 2.0, '#A5C882', '#6B8F4E', unit_step=1)
fruta('graviola', 201, 'Graviola', 0.1, 'frutas-outras', ('fatia', 100), 1.6, '#F5F5F0', '#6B8F4E', unit_step=1)
fruta('limao', 220, 'Limão', 0.1, 'limao', ('unidade', 60), 1.6, '#9CCC65', '#689F38', auto=False, unit_step=1)
F('acai', 168, 'Açaí (polpa pura)', 'iogurte', pop=0.5, buy='acai', notags=['dairy', 'lactose'], tags=['vegan'], roles=['fruit'], measures=[('pacote', 100)], look=('scoop', '#4A148C', '#6A1B9A'))
F('acai-tigela', 167, 'Açaí na tigela (com xarope)', 'iogurte', pop=0.4, auto=False, buy='acai', factor=1.0, notags=['dairy', 'lactose'], roles=['fruit', 'sweet'], measures=[('tigela 300 ml', 300), ('tigela 500 ml', 500)], look=('scoop', '#4A148C', '#7B1FA2'))
F('uva-passa', {'k': 299, 'p': 3.1, 'c': 79.2, 'f': 0.5, 'fib': 3.7, 'src': 'usda', 'ref': 'Raisins, seedless'}, 'Uva-passa', 'cereal', pop=0.25, buy='uva-passa', roles=['fruit'], measures=[('colher de sopa', 10)], portion=(5, 15, 40), look=('seeds', '#5D3A3A', '#3E2626'))
F('tamara', {'k': 282, 'p': 2.5, 'c': 75.0, 'f': 0.4, 'fib': 8.0, 'src': 'usda', 'ref': 'Dates, deglet noor'}, 'Tâmara', 'fruta', pop=0.2, buy='tamara', measures=[('unidade', 8)], unit=('unidade', 8), unit_step=1, portion=(8, 24, 64), look=('date', '#7B4A2A', '#5C351C'))
F('suco-laranja', 215, 'Suco de laranja natural', 'bebida', pop=0.5, buy='suco-laranja', roles=['drink', 'fruit'], meals=['cafe', 'lanche', 'almoco'], look=('liquid', '#FFB74D', '#F7931E'))
F('agua-coco', 478, 'Água de coco', 'bebida', pop=0.3, buy='agua-coco', look=('liquid', '#F1F8E9', '#DCEDC8'))

# ================================= VERDURAS ==================================
def folha(id, src, name, pop, buy, color, accent, **kw):
    F(id, src, name, 'folha', pop=pop, buy=buy, factor=kw.pop('factor', 1.3), look=('leaves', color, accent), tags=['vegan'], **kw)


folha('alface', 78, 'Alface', 0.95, 'alface', '#8BC34A', '#689F38', alias=['salada'])
folha('alface-americana', 77, 'Alface americana', 0.4, 'alface', '#C5E1A5', '#9CCC65')
folha('alface-roxa', 80, 'Alface roxa', 0.2, 'alface', '#9C4A6E', '#7CB342')
folha('rucula', 152, 'Rúcula', 0.6, 'rucula', '#4E8F2E', '#33691E')
folha('agriao', 75, 'Agrião', 0.4, 'agriao', '#3E8E41', '#2E6B30')
folha('couve-crua', 115, 'Couve crua (fatiada)', 0.3, 'couve', '#2E7D32', '#1B5E20')
folha('espinafre-cru', 119, 'Espinafre cru', 0.2, 'espinafre', '#2E7D32', '#1B5E20')
folha('acelga', 74, 'Acelga', 0.2, 'folhas-outras', '#C5E1A5', '#F1F8E9')
folha('almeirao', 84, 'Almeirão', 0.15, 'folhas-outras', '#558B2F', '#33691E')
folha('chicoria', 111, 'Chicória (escarola)', 0.15, 'folhas-outras', '#7CB342', '#558B2F')
folha('repolho', 149, 'Repolho (cru)', 0.5, 'repolho', '#E6EE9C', '#C5E1A5', factor=1.1)
folha('repolho-roxo', 150, 'Repolho roxo (cru)', 0.35, 'repolho-roxo', '#7B1F5A', '#A64D8C', factor=1.1)


def cru(id, src, name, pop, buy, color, accent, shape='slices', **kw):
    F(id, src, name, 'cru', pop=pop, buy=buy, factor=kw.pop('factor', 1.05), look=(shape, color, accent), tags=['vegan'], **kw)


cru('tomate', 157, 'Tomate', 0.95, 'tomate', '#E53935', '#FFCDD2', alias=['tomate cereja'], measures=[('rodela', 15), ('unidade média', 100)])
cru('pepino', 142, 'Pepino', 0.6, 'pepino', '#9CCC65', '#F1F8E9', measures=[('rodela', 10), ('unidade', 150)], factor=1.1)
cru('cenoura-crua', 110, 'Cenoura ralada', 0.7, 'cenoura', '#F57C00', '#FFB74D', 'shreds', factor=1.15)
cru('beterraba-crua', 98, 'Beterraba ralada', 0.35, 'beterraba', '#8E1B3A', '#B03A5B', 'shreds', factor=1.2)
cru('cebola', 107, 'Cebola', 0.25, 'cebola', '#F3E5F5', '#CE93D8', 'rings', factor=1.1)
cru('pimentao', 144, 'Pimentão', 0.25, 'pimentao', '#43A047', '#C8E6C9', 'strips', factor=1.2)
cru('palmito', 139, 'Palmito (conserva)', 0.4, 'palmito', '#F5F0DC', '#E6DCB8', 'rings', factor=1.0)
cru('rabanete', 148, 'Rabanete', 0.1, 'legumes-outros', '#E91E63', '#FCE4EC', factor=1.2)
F('tabule', 549, 'Tabule', 'cru', pop=0.25, auto=False, buy='preparados', tags=['gluten', 'vegan'], look=('mixed_salad', '#C5A15A', '#4CAF50'))
F('salada-maionese', 545, 'Salada de maionese', 'cru', pop=0.4, auto=False, buy='preparados', tags=['egg'], look=('mixed_salad', '#F5EFD5', '#F57C00'))

# ============================== LEGUMES COZIDOS ==============================
def cozido(id, src, name, pop, buy, color, accent, shape='chunks', **kw):
    F(id, src, name, 'cozido', pop=pop, buy=buy, factor=kw.pop('factor', 1.15), look=(shape, color, accent), tags=['vegan'] + kw.pop('tags', []), **kw)


cozido('brocolis', 100, 'Brócolis cozido', 0.9, 'brocolis', '#2E7D32', '#1B5E20', 'florets', factor=1.5)
cozido('couve-flor', 118, 'Couve-flor cozida', 0.45, 'couve-flor', '#EFEBDF', '#D7CCB4', 'florets', factor=1.6)
cozido('cenoura-cozida', 109, 'Cenoura cozida', 0.55, 'cenoura', '#F57C00', '#E65100', 'coins')
cozido('abobrinha', 72, 'Abobrinha refogada', 0.65, 'abobrinha', '#9CCC65', '#E6EE9C', 'coins', factor=1.1)
cozido('berinjela', 95, 'Berinjela cozida', 0.3, 'berinjela', '#5E3A6E', '#D1C4E9', 'coins', factor=1.1)
cozido('chuchu', 112, 'Chuchu cozido', 0.45, 'chuchu', '#C5E1A5', '#AED581')
cozido('vagem', {'k': 35, 'p': 1.9, 'c': 7.9, 'f': 0.3, 'fib': 3.2, 'src': 'usda', 'ref': 'Beans, snap, green, cooked'}, 'Vagem cozida', 0.45, 'vagem', '#558B2F', '#7CB342', 'strips')
cozido('beterraba-cozida', 97, 'Beterraba cozida', 0.45, 'beterraba', '#8E1B3A', '#6D1029', 'cubes', factor=1.3)
cozido('abobora', 64, 'Abóbora cabotiá cozida', 0.55, 'abobora', '#F39C12', '#D35400', 'cubes', factor=1.4)
cozido('couve-refogada', 116, 'Couve refogada', 0.55, 'couve', '#2E7D32', '#1B5E20', 'leaves', factor=1.3)
cozido('espinafre-refogado', 120, 'Espinafre refogado', 0.3, 'espinafre', '#1B5E20', '#2E7D32', 'leaves', factor=1.6)
cozido('quiabo', {'k': 22, 'p': 1.9, 'c': 4.5, 'f': 0.2, 'fib': 2.5, 'src': 'usda', 'ref': 'Okra, cooked'}, 'Quiabo cozido', 0.15, 'quiabo', '#689F38', '#AED581', 'coins')
cozido('repolho-refogado', 151, 'Repolho roxo refogado', 0.25, 'repolho-roxo', '#7B1F5A', '#A64D8C', 'leaves')
cozido('legumes-vapor', 546, 'Legumes no vapor (mix)', 0.6, 'legumes-outros', '#F57C00', '#2E7D32', 'medley', factor=1.2)
cozido('seleta-legumes', 154, 'Seleta de legumes (lata)', 0.2, 'seleta-lata', '#F7D046', '#8BC34A', 'medley', factor=1.0)
cozido('abobora-refogada', 68, 'Abóbora moranga refogada', 0.2, 'abobora', '#F39C12', '#D35400', 'cubes', factor=1.3)
cozido('jilo', 127, 'Jiló', 0.05, 'legumes-outros', '#7CB342', '#C5E1A5', 'coins', auto=False)
cozido('maxixe', 134, 'Maxixe', 0.05, 'legumes-outros', '#7CB342', '#C5E1A5', 'coins', auto=False)
cozido('cogumelo', {'k': 28, 'p': 2.2, 'c': 5.3, 'f': 0.5, 'fib': 2.2, 'src': 'usda', 'ref': 'Mushrooms, white, cooked'}, 'Cogumelo (champignon) refogado', 0.2, 'legumes-outros', '#D7CCC8', '#A1887F', 'mushrooms')

# ================================= GORDURAS ==================================
F('azeite', 260, 'Azeite de oliva', 'gordura', pop=0.9, buy='azeite', tags=['vegan'])
F('oleo', 272, 'Óleo de soja', 'gordura', pop=0.3, auto=False, buy='oleo', tags=['vegan'], look=('drizzle', '#F7E08A', '#E6C84D'))
F('oleo-coco', {'k': 884, 'p': 0, 'c': 0, 'f': 100, 'fib': 0, 'src': 'usda'}, 'Óleo de coco', 'gordura', pop=0.15, auto=False, buy='oleo-coco', tags=['vegan'], look=('drizzle', '#FFFFFF', '#EEEEEE'))
F('manteiga', 261, 'Manteiga', 'gordura', pop=0.5, buy='manteiga', tags=['dairy'], meals=['cafe', 'lanche', 'ceia'], measures=[('ponta de faca', 5), ('colher de chá', 5)], look=('scoop', '#FFE58A', '#F6D365'))
F('margarina', 265, 'Margarina', 'gordura', pop=0.3, auto=False, buy='margarina', meals=['cafe', 'lanche'], measures=[('ponta de faca', 5)], look=('scoop', '#FFEB99', '#F6D365'))
F('maionese', 524, 'Maionese', 'gordura', pop=0.3, auto=False, buy='maionese', tags=['egg'], measures=[('colher de sopa', 12)], look=('scoop', '#FFF8E1', '#FFECB3'))

# =============================== OLEAGINOSAS =================================
F('pasta-amendoim', 558, 'Pasta de amendoim integral', 'oleaginosa', pop=0.75, buy='pasta-amendoim', tags=['vegan'], roles=['fat_food', 'protein_light'], measures=[('colher de sopa', 15), ('colher de chá', 5)], look=('scoop', '#C68E4E', '#9A6A33'), alias=['pasta de amendoim'])
F('amendoim', 558, 'Amendoim torrado', 'oleaginosa', pop=0.45, buy='amendoim', tags=['vegan'])
F('castanha-caju', 588, 'Castanha-de-caju', 'oleaginosa', pop=0.45, buy='castanha-caju', tags=['vegan'], look=('nuts', '#E3C08D', '#C69C5F'))
F('castanha-para', 589, 'Castanha-do-pará', 'oleaginosa', pop=0.45, buy='castanha-para', tags=['vegan'], measures=[('unidade', 4), ('punhado', 15)], look=('nuts', '#B98A5B', '#8C6239'))
F('amendoa', 587, 'Amêndoa', 'oleaginosa', pop=0.35, buy='amendoa', tags=['vegan'], look=('nuts', '#B5835A', '#8C5E39'))
F('nozes', 597, 'Nozes', 'oleaginosa', pop=0.3, buy='nozes', tags=['vegan'], look=('nuts', '#A87B4F', '#7A5432'))
F('gergelim', 593, 'Gergelim', 'cereal', pop=0.1, auto=False, buy='temperos', roles=['fat_food'], measures=[('colher de sopa', 8)], look=('seeds', '#F2E4C4', '#D9C79A'))
F('coco-ralado', 590, 'Coco fresco', 'oleaginosa', pop=0.15, auto=False, buy='frutas-outras', look=('crumbs', '#FFFFFF', '#EEEEEE'))

# ================================== DOCES ====================================
F('mel', 507, 'Mel', 'doce', pop=0.5, buy='mel', tags=['honey'], measures=[('colher de chá', 7), ('colher de sopa', 20)], portion=(5, 10, 30), look=('drizzle', '#F2A900', '#C98A00'))
F('acucar', 494, 'Açúcar', 'doce', pop=0.4, auto=False, buy='acucar', tags=['vegan'], measures=[('colher de chá', 5), ('colher de sopa', 12)], look=('powder', '#FFFFFF', '#EEEEEE'))
F('chocolate-ao-leite', 495, 'Chocolate ao leite', 'doce', pop=0.45, auto=False, buy='chocolate', tags=['dairy', 'lactose'], measures=[('quadradinho', 5), ('barra pequena', 25)], look=('bar', '#6D4C41', '#4E342E'))
F('chocolate-amargo', 498, 'Chocolate meio amargo', 'doce', pop=0.35, auto=False, buy='chocolate', measures=[('quadradinho', 5), ('barra pequena', 25)], look=('bar', '#3E2723', '#2B1B17'))
F('doce-de-leite', 501, 'Doce de leite', 'doce', pop=0.25, auto=False, buy='doces', tags=['dairy', 'lactose'], measures=[('colher de sopa', 20)])
F('goiabada', 198, 'Goiabada', 'doce', pop=0.25, auto=False, buy='doces', tags=['vegan'], measures=[('fatia', 30)], look=('cubes', '#B71C1C', '#7F0000'))
F('pacoca', 579, 'Paçoca', 'doce', pop=0.35, auto=False, buy='doces', tags=['vegan'], measures=[('unidade', 20)], look=('cubes', '#D7A86E', '#B5834A'))
F('achocolatado', 491, 'Achocolatado em pó', 'doce', pop=0.3, auto=False, buy='achocolatado', measures=[('colher de sopa', 12)], look=('powder', '#6D4C41', '#4E342E'))
F('sorvete', {'k': 207, 'p': 3.5, 'c': 23.6, 'f': 11.0, 'fib': 0.7, 'src': 'usda', 'ref': 'Ice creams, vanilla'}, 'Sorvete de creme', 'doce', pop=0.35, auto=False, buy='doces', tags=['dairy', 'lactose'], measures=[('bola', 60)], look=('scoop', '#FFF3D6', '#F5DFA8'))
F('brigadeiro', {'k': 410, 'p': 4.5, 'c': 60.0, 'f': 17.0, 'fib': 1.5, 'src': 'calc', 'ref': 'Leite condensado + chocolate + manteiga (receita média)'}, 'Brigadeiro', 'doce', pop=0.3, auto=False, buy='doces', tags=['dairy', 'lactose'], measures=[('unidade', 20)], look=('meatball', '#4E342E', '#3E2723'))
F('geleia', {'k': 250, 'p': 0.4, 'c': 62.0, 'f': 0.1, 'fib': 1.0, 'src': 'usda', 'ref': 'Jams and preserves'}, 'Geleia de fruta', 'doce', pop=0.25, auto=False, buy='doces', tags=['vegan'], measures=[('colher de chá', 8)], look=('scoop', '#C62828', '#8E0000'))
F('marmelada', 506, 'Marmelada', 'doce', pop=0.05, auto=False, buy='doces')
F('pe-de-moleque', 580, 'Pé de moleque', 'doce', pop=0.1, auto=False, buy='doces')
F('rapadura', 510, 'Rapadura', 'doce', pop=0.1, auto=False, buy='doces')

# ================================== BEBIDAS ==================================
F('cafe', 471, 'Café (sem açúcar)', 'bebida', pop=0.9, buy='cafe', factor=0.1, tags=['vegan'], measures=[('xícara pequena', 50), ('xícara', 150)], portion=(50, 100, 300), alias=['cafe preto', 'cafezinho'])
F('cafe-com-leite', {'k': 34, 'p': 1.9, 'c': 3.0, 'f': 1.7, 'fib': 0.0, 'src': 'calc', 'ref': 'Café coado + leite integral (1:1)'}, 'Café com leite (sem açúcar)', 'bebida', pop=0.65, buy='leite', factor=0.5, tags=['dairy', 'lactose'], measures=[('xícara', 150), ('copo', 200)], look=('liquid', '#C8A27A', '#A67C52'))
F('cha', 477, 'Chá (sem açúcar)', 'bebida', pop=0.3, buy='cha', factor=0.01, tags=['vegan'], look=('liquid', '#D4A373', '#B5835A'))
F('cha-mate', 476, 'Chá mate (sem açúcar)', 'bebida', pop=0.15, auto=False, buy='cha', factor=0.01, tags=['vegan'], look=('liquid', '#C9A35B', '#A68138'))
F('refrigerante', 480, 'Refrigerante (cola)', 'bebida', pop=0.4, auto=False, buy='bebidas', tags=['vegan', 'processado'], look=('liquid', '#3E2723', '#5D4037'))
F('refrigerante-guarana', 481, 'Refrigerante (guaraná)', 'bebida', pop=0.3, auto=False, buy='bebidas', tags=['vegan', 'processado'], look=('liquid', '#C1440E', '#E36414'))
F('refrigerante-zero', {'k': 0.4, 'p': 0, 'c': 0, 'f': 0, 'fib': 0, 'src': 'rotulo'}, 'Refrigerante zero', 'bebida', pop=0.4, auto=False, buy='bebidas', tags=['vegan', 'processado'], look=('liquid', '#3E2723', '#5D4037'))
F('suco-uva', 258, 'Suco de uva integral', 'bebida', pop=0.2, auto=False, buy='bebidas', tags=['vegan'], look=('liquid', '#6A1B4D', '#4A1236'))
F('isotonico', 470, 'Bebida isotônica', 'bebida', pop=0.2, auto=False, buy='bebidas', tags=['vegan'], look=('liquid', '#4FC3F7', '#0288D1'))
F('cerveja', 474, 'Cerveja', 'bebida', pop=0.4, auto=False, buy='bebidas', tags=['vegan', 'gluten'], measures=[('lata', 350), ('long neck', 355), ('copo', 300)], look=('liquid', '#F9A825', '#FFF8E1'))
F('caldo-cana', 473, 'Caldo de cana', 'bebida', pop=0.05, auto=False, buy='bebidas', tags=['vegan'], look=('liquid', '#D4E157', '#AFB42B'))

# ============================ LANCHES E SALGADOS =============================
F('pastel-carne', 56, 'Pastel de carne', 'salgado', pop=0.35, buy='salgados', tags=['meat'], measures=[('unidade', 80)])
F('pastel-queijo', 58, 'Pastel de queijo', 'salgado', pop=0.3, buy='salgados', tags=['dairy', 'lactose'], measures=[('unidade', 80)])
F('quibe', 442, 'Quibe frito', 'salgado', pop=0.3, buy='salgados', tags=['meat'], measures=[('unidade', 70)], unit=('unidade', 70), look=('meatball', '#8C5A3C', '#6B4226'))
F('empada', 389, 'Empada de frango', 'salgado', pop=0.2, buy='salgados', tags=['meat', 'egg'], notags=['frito'], measures=[('unidade', 50)], unit=('unidade', 50))
F('acaraje', 525, 'Acarajé', 'salgado', pop=0.1, buy='salgados', notags=['gluten'], measures=[('unidade', 100)], unit=('unidade', 100))
F('pizza', {'k': 268, 'p': 11.4, 'c': 30.0, 'f': 11.2, 'fib': 1.9, 'src': 'usda', 'ref': 'Pizza, cheese, regular crust'}, 'Pizza de mussarela', 'salgado', pop=0.5, buy='salgados', notags=['frito'], tags=['dairy', 'lactose'], meals=['jantar', 'lanche', 'almoco'], measures=[('fatia', 100)], unit=('fatia', 100), unit_step=0.5, portion=(50, 200, 400), look=('pizza', '#F4C542', '#C0392B'))
F('x-burguer', {'k': 250, 'p': 13.0, 'c': 25.0, 'f': 11.0, 'fib': 1.3, 'src': 'usda', 'ref': 'Cheeseburger, single patty'}, 'X-burguer (sanduíche)', 'salgado', pop=0.45, buy='salgados', notags=['frito'], tags=['meat', 'dairy', 'lactose'], meals=['jantar', 'lanche', 'almoco'], measures=[('unidade', 180)], unit=('unidade', 180), portion=(180, 180, 360), look=('burger', '#D4893F', '#6E3A28'))
F('cachorro-quente', {'k': 247, 'p': 10.0, 'c': 24.0, 'f': 12.5, 'fib': 1.0, 'src': 'usda', 'ref': 'Hot dog, plain'}, 'Cachorro-quente', 'salgado', pop=0.3, buy='salgados', notags=['frito'], tags=['meat'], meals=['lanche', 'jantar'], measures=[('unidade', 120)], unit=('unidade', 120), look=('hotdog', '#D4893F', '#C0392B'))
F('sanduiche-natural', {'k': 190, 'p': 11.0, 'c': 22.0, 'f': 6.0, 'fib': 2.5, 'src': 'calc', 'ref': 'Pão integral + frango + cenoura + requeijão (receita média)'}, 'Sanduíche natural de frango', 'salgado', pop=0.4, buy='salgados', notags=['frito', 'processado'], tags=['meat', 'dairy', 'lactose'], measures=[('unidade', 150)], unit=('unidade', 150), look=('sandwich', '#D9A45B', '#E6C08F'))
F('sushi', {'k': 150, 'p': 5.5, 'c': 28.0, 'f': 1.5, 'fib': 0.8, 'src': 'usda', 'ref': 'Sushi, nigiri/maki (média)'}, 'Sushi (peça)', 'salgado', pop=0.35, buy='salgados', notags=['frito', 'processado', 'gluten'], tags=['fish'], meals=['almoco', 'jantar'], measures=[('peça', 25)], unit=('peça', 25), portion=(100, 250, 500), look=('sushi', '#FFFFFF', '#F28A5D'))
F('temaki', {'k': 165, 'p': 6.5, 'c': 24.0, 'f': 4.5, 'fib': 0.8, 'src': 'calc', 'ref': 'Temaki de salmão (média)'}, 'Temaki de salmão', 'salgado', pop=0.25, buy='salgados', notags=['frito', 'processado', 'gluten'], tags=['fish'], meals=['almoco', 'jantar', 'lanche'], measures=[('unidade', 130)], unit=('unidade', 130), look=('sushi', '#263238', '#F28A5D'))
F('yakisoba', 556, 'Yakisoba', 'preparo', pop=0.3, auto=False, buy='preparados', zone='base', tags=['meat', 'gluten'], look=('pasta', '#C98B4A', '#558B2F'))
F('feijao-com-arroz', {'k': 107, 'p': 3.5, 'c': 21.6, 'f': 0.35, 'fib': 4.5, 'src': 'calc', 'ref': '50% arroz branco + 50% feijão carioca (TACO)'}, 'Arroz com feijão (misturado)', 'arroz', pop=0.4, auto=False, buy='preparados', roles=['carb_base', 'legume'], look=('grains', '#E8D9B8', '#8B5A3C'))


# ======================= MAIS ITENS PARA REGISTRO (TACO) =====================
F('paleta', 374, 'Paleta bovina cozida', 'carne', pop=0.15, buy='acem', factor=1.4, look=('chunks', '#7A3E2B', '#5C2E20'))
F('cupim', 353, 'Cupim assado', 'carne', pop=0.15, auto=False, buy='costela', factor=1.5)
F('lingua', 365, 'Língua bovina cozida', 'carne', pop=0.05, auto=False, buy='peixe-outros', factor=1.4)
F('charque', 338, 'Charque cozido', 'carne', pop=0.1, auto=False, buy='carne-seca', factor=1.0, look=('mince', '#8C4A33', '#5C2E20'))
F('dobradinha', 536, 'Dobradinha', 'preparo', pop=0.05, auto=False, buy='preparados', tags=['meat'])
F('frango-caipira', 393, 'Frango caipira cozido (sem pele)', 'frango', pop=0.1, buy='frango-inteiro', factor=2.0, look=('drumstick', '#D9A066', '#A86F35'))
F('frango-coxa-pele', 396, 'Coxa de frango assada com pele', 'frango', pop=0.25, auto=False, buy='coxa-frango', factor=1.9, look=('drumstick', '#C98540', '#9A5F25'))
F('frango-acafrao', 541, 'Frango com açafrão', 'preparo', pop=0.05, auto=False, buy='preparados', tags=['meat'], look=('sauce', '#F2B544', '#D9962B'))
F('pescada-frita', 305, 'Pescada frita', 'peixe', pop=0.15, auto=False, buy='peixe-outros', factor=1.6, tags=['frito'], look=('fish', '#D9A04A', '#B5792B'))
F('merluza-frita', 303, 'Merluza frita', 'peixe', pop=0.1, auto=False, buy='merluza', factor=1.5, tags=['frito'], look=('fish', '#D9A04A', '#B5792B'))
F('manjuba-frita', 300, 'Manjuba frita', 'peixe', pop=0.05, auto=False, buy='peixe-outros', factor=1.6, tags=['frito'])
F('camarao-frito', 286, 'Camarão frito', 'peixe', pop=0.15, auto=False, buy='camarao', factor=1.6, tags=['frito'], look=('shrimp', '#E08A4A', '#F4C3A0'))
F('salmao-pele', 315, 'Salmão grelhado com pele', 'peixe', pop=0.2, buy='salmao', factor=1.35, look=('fish', '#F28A5D', '#F7C2A5'))
F('virado-paulista', 555, 'Virado à paulista', 'preparo', pop=0.1, auto=False, buy='preparados', tags=['meat', 'egg'], look=('mixed', '#8B5A3C', '#F6B91C'))
F('bolinho-arroz', 530, 'Bolinho de arroz', 'salgado', pop=0.1, buy='salgados', tags=['egg'], measures=[('unidade', 30)], unit=('unidade', 30))
F('charuto-repolho', 532, 'Charuto de repolho', 'preparo', pop=0.05, auto=False, buy='preparados', tags=['meat'], look=('mixed', '#C5E1A5', '#7A3E2B'))
F('vatapa', 554, 'Vatapá', 'preparo', pop=0.05, auto=False, buy='preparados', tags=['fish', 'gluten'], look=('sauce', '#F2C94C', '#E0A82E'))
F('pamonha', 47, 'Pamonha', 'doce', pop=0.1, auto=False, buy='doces', notags=[], measures=[('unidade', 150)], look=('mash', '#F7E08A', '#7CB342'))
F('curau', 29, 'Curau de milho', 'doce', pop=0.05, auto=False, buy='doces', tags=['dairy', 'lactose'], measures=[('tigela pequena', 150)], look=('mash', '#F7E08A', '#F2C94C'))
F('canjica', 20, 'Canjica com leite', 'doce', pop=0.05, auto=False, buy='doces', tags=['dairy', 'lactose'], measures=[('tigela pequena', 150)], look=('grains', '#FFF8E1', '#F2E3BC'))
F('leite-fermentado', 460, 'Leite fermentado', 'leite', pop=0.2, auto=False, buy='iogurte-natural', measures=[('frasco', 80)], look=('liquid', '#FFF3E0', '#FFE0B2'))
F('bebida-lactea', 446, 'Bebida láctea (sabor fruta)', 'leite', pop=0.15, auto=False, buy='iogurte-natural', look=('liquid', '#FFCCBC', '#FFAB91'))
F('petit-suisse', 466, 'Petit suisse de morango', 'iogurte', pop=0.05, auto=False, buy='iogurte-natural', measures=[('pote', 40)], look=('scoop', '#F8BBD0', '#F48FB1'))
F('queijo-meia-cura', 462, 'Queijo minas meia cura', 'queijo', pop=0.2, buy='queijo-minas', measures=[('fatia', 20)], unit=('fatia', 20), look=('cheese', '#F7E4A1', '#E8CC6A'))
fruta('banana-maca', 178, 'Banana maçã', 0.3, 'banana', ('unidade', 65), 1.5, '#F7DE7A', '#C9A227', 'banana')
fruta('laranja-lima', 212, 'Laranja lima', 0.2, 'laranja', ('unidade média', 130), 1.5, '#F9A825', '#E08A0A')
fruta('nespera', 240, 'Nêspera', 0.05, 'frutas-outras', ('unidade', 30), 1.3, '#F9A825', '#E08A0A', unit_step=1)
fruta('figo', 194, 'Figo', 0.1, 'frutas-outras', ('unidade', 50), 1.05, '#7B3F61', '#C48FA8', unit_step=1)
fruta('jaca', 204, 'Jaca', 0.05, 'frutas-outras', ('xícara (bagos)', 150), 2.5, '#F6C945', '#C9A227', 'wedge', unit_step=1)
fruta('roma', 249, 'Romã', 0.05, 'frutas-outras', ('xícara (sementes)', 100), 2.0, '#C2185B', '#880E4F', 'berries', unit_step=1)
fruta('cupuacu', 192, 'Cupuaçu', 0.05, 'frutas-outras', ('xícara', 100), 2.5, '#F5EBD5', '#8D6E63', unit_step=1)
F('pinhao', 595, 'Pinhão cozido', 'oleaginosa', pop=0.05, auto=False, buy='frutas-outras', roles=['carb_base'], measures=[('unidade', 7)], look=('nuts', '#8D4F2E', '#E3C08D'))
F('quindim', 509, 'Quindim', 'doce', pop=0.05, auto=False, buy='doces', tags=['egg'], measures=[('unidade', 35)], look=('cake', '#FBC02D', '#F9A825'))
F('cocada', 499, 'Cocada branca', 'doce', pop=0.05, auto=False, buy='doces', tags=['dairy', 'lactose'], measures=[('unidade', 30)], look=('cubes', '#FFFFFF', '#EEEEEE'))
F('doce-abobora', 500, 'Doce de abóbora', 'doce', pop=0.05, auto=False, buy='doces', tags=['vegan'], measures=[('colher de sopa', 25)], look=('scoop', '#F39C12', '#D35400'))
F('refrigerante-laranja', 482, 'Refrigerante (laranja)', 'bebida', pop=0.1, auto=False, buy='bebidas', tags=['vegan', 'processado'], look=('liquid', '#FB8C00', '#EF6C00'))
F('molho-tomate', 159, 'Molho de tomate', 'gordura', pop=0.4, auto=False, buy='molho-tomate', roles=['sweet'], tags=['vegan'], measures=[('colher de sopa', 15), ('concha pequena', 60)], portion=(15, 45, 150), step=15, look=('sauce', '#C62828', '#E53935'))
F('ketchup', {'k': 101, 'p': 1.0, 'c': 27.4, 'f': 0.1, 'fib': 0.3, 'src': 'usda', 'ref': 'Catsup'}, 'Ketchup', 'gordura', pop=0.2, auto=False, buy='temperos', tags=['vegan', 'processado'], measures=[('colher de sopa', 15)], look=('sauce', '#C62828', '#B71C1C'))
F('shoyu', 518, 'Shoyu', 'gordura', pop=0.2, auto=False, buy='temperos', tags=['vegan', 'gluten'], measures=[('colher de sopa', 15)], look=('liquid', '#3E2723', '#5D4037'))
F('azeitona', 521, 'Azeitona verde', 'gordura', pop=0.15, auto=False, buy='temperos', tags=['vegan'], measures=[('unidade', 4)], look=('olives', '#7CB342', '#558B2F'))
F('creme-ricota', {'k': 145, 'p': 8.0, 'c': 4.0, 'f': 11.0, 'fib': 0.0, 'src': 'rotulo'}, 'Creme de ricota', 'cremoso', pop=0.2, buy='ricota')

# ============================== VALIDAÇÕES ===================================
for f in FOODS:
    p = f['per100']
    est = p['p'] * 4 + p['c'] * 4 + p['f'] * 9
    if p['kcal'] > 20 and abs(est - p['kcal']) / p['kcal'] > 0.25 and f['id'] not in ('cafe', 'cha', 'chia', 'linhaca', 'cerveja'):
        print(f"aviso: kcal x macros divergem em {f['id']}: {p['kcal']} vs {est:.0f}")
    mn, ty, mx = f['portion']
    assert mn <= ty <= mx, f['id']
    assert f['step'] > 0, f['id']

FOODS.sort(key=lambda f: (-f['pop'], f['name']))
os.makedirs(OUT_DIR, exist_ok=True)
with open(os.path.join(OUT_DIR, 'foods.json'), 'w', encoding='utf-8') as fh:
    json.dump(FOODS, fh, ensure_ascii=False, separators=(',', ':'))
with open(os.path.join(OUT_DIR, 'market.json'), 'w', encoding='utf-8') as fh:
    json.dump(sorted(MARKET.values(), key=lambda m: m['name']), fh, ensure_ascii=False, separators=(',', ':'))
print(f'{len(FOODS)} alimentos, {len(MARKET)} itens de mercado, {sum(1 for f in FOODS if f["auto"])} usados no cardápio automático')
