import sys,json
for line in sys.stdin:
    if line.startswith('RES '):
        d=json.loads(line[4:]); print('still',d.get('still'),'frame',d.get('frame'))
        print(' '.join(f'{a}s:{b}/{c}/rs{r}/{k}k' for a,b,c,r,k in d['trace'])); [print(l) for l in d['log']]
