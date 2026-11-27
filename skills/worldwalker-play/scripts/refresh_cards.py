"""Extract the bilingual card reference from a Worldwalker player build."""

import argparse
import json
from pathlib import Path
from zipfile import ZipFile


def read_player(path):
    if path.suffix.lower() == '.html':
        return path.read_text(encoding='utf-8-sig')
    if path.suffix.lower() not in ('.apk', '.zip'):
        raise ValueError('Expected a player HTML, APK, or TapTap ZIP')
    with ZipFile(path) as archive:
        if path.suffix.lower() == '.apk':
            entry = 'assets/web/index.html'
        else:
            candidates = [name for name in archive.namelist()
                          if name == 'index.html' or name.endswith('/index.html')]
            if len(candidates) != 1:
                raise ValueError('Expected one index.html in the player ZIP')
            entry, = candidates
        return archive.read(entry).decode('utf-8-sig')


def value_after(source, marker):
    return json.JSONDecoder().raw_decode(source.split(marker, 1)[1].lstrip())[0]


def card_line(key, card, english):
    card_type = (f"怪物 {card['atk']}/{card['hp']}" if card['kind'] == 'unit'
                 else f"持续魔法 {card['duration']}s" if card.get('duration')
                 else '魔法')
    chinese_text = ' '.join(card['text'].splitlines())
    english_text = ' '.join(english[card['text']].splitlines())
    return (f"- `{key}` · {card['short']} / {english[card['short']]} · "
            f"{card_type} · 部署 {card['deploy']:g}s · {chinese_text} / {english_text}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('build', type=Path)
    parser.add_argument('--output', type=Path, default=Path(__file__).resolve().parents[1] / 'references/cards.md')
    args = parser.parse_args()

    player = read_player(args.build)
    campaign = value_after(player, ',CAMPAIGN=')
    cards = value_after(campaign, 'const CARD_DATA=')
    english = value_after(campaign, 'const CAMPAIGN_EN=')
    lines = [card_line(key, card, english) for key, card in sorted(cards.items())]
    intro = ('# 玩家版卡牌速查\n\n'
             f'来源：`{args.build.as_posix()}`。共 {len(lines)} 张。怪物数值按攻击／生命排列。'
             '字段、时点和限制以当前版本卡牌详情为准。\n\n')
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(intro + '\n'.join(lines) + '\n', encoding='utf-8')
    print(f'Wrote {len(lines)} bilingual cards to {args.output.name}')


if __name__ == '__main__':
    main()
