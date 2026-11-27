from pathlib import Path
p=Path('work/player/build.cjs');s=p.read_text(encoding='utf-8');s=s.replace("campaign.replace('<script src=\"'+f+'\"></script>','<script>'+", "campaign.replace('<script src=\"'+f+'\"></script>',()=>'<script>'+ ");p.write_text(s,encoding='utf-8')
