"""Convert the reviewed Woods program and data for the 16-bit Watcom runtime."""
from pathlib import Path
import re
import sys
import tarfile
import hashlib

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "woods-350"))
from woods import ARCHIVE, translate, records


def sixbit(match):
    # The database uses only ASCII 32..95. Keep five symbols per integer
    # with space = zero, instead of truncating the fifth letter of each word.
    word = int(match[0]).to_bytes(8, 'little')[:5].replace(b'\t', b' ')
    assert all(32 <= n <= 95 for n in word),word
    return str(sum((n - 32) << (6*i) for i, n in enumerate(word)))


def fixed(s):
    label, text = re.fullmatch(r'(\d*) *(.*)', s).groups()
    if label and text.startswith('DO '):
        yield label.rjust(5)+' CONTINUE'
        label = ''
    prefix = label.rjust(5)+' '
    while text:
        yield prefix+text[:66]
        prefix, text = '     &', text[66:]


def watcom(main, lib):
    source = '\n'.join(translate(main, lib))
    # The original jumps back into a DO from its hint subroutine.
    source = source.replace('2600 DO 2602 HINT=4,HNTMAX','2600 HINT=4\n2601 CONTINUE')
    source = source.replace('2602 CONTINUE','2602 HINT=HINT+1\nIF(HINT.LE.HNTMAX)GOTO 2601')
    assert source.count('2601 ') == 1
    for line in source.splitlines():
        if line.startswith(('1000 FORMAT','1999 FORMAT')):
            continue
        line = re.sub(r'\d{19}', sixbit, line)
        if line.startswith("OPEN("):
            line = "OPEN(1,FILE='TEXT',STATUS='OLD')"
        if line.startswith('8300 PRINT'):
            line = "8300 PRINT '(A)', ' USE THE PLAYER SAVE CONTROL TO SUSPEND.'"
        if line.startswith('PRINT 2,(LINES'):
            line = 'CALL OUTPUT(LINES(K),L-K+1)'
        if line.startswith('PRINT 20212'):
            line = 'PRINT 20212,K,CHAR(MOD(KK,64)+32),CHAR(KK/64+32)'
        if line.startswith('20212 FORMAT'):
            line = line.replace('A2','2A1')
        if line.startswith('PRINT ') and '(TK(I),I=1,K)' in line:
            line = line.replace('TK(I)','CHAR(TK(I))')
        line = line.replace('I20','I10')
        yield from fixed(line)


def build(archive, out):
    with archive.open('rb') as file:
        if hashlib.file_digest(file, 'sha256').hexdigest() != ARCHIVE:
            raise ValueError('Unexpected Woods archive')
        file.seek(0)
        with tarfile.open(fileobj=file,mode='r:gz') as tar:
            main,lib,data = [tar.extractfile('adv350-pdp10/'+name).read().decode('ascii')
                             for name in ('adven.f4','advn2.f4','adven.dat')]
    with (out/'cave.for').open('w', encoding='ascii',newline='\r\n') as f:
        for line in watcom(main,lib):
            print(line,file=f)
        f.write((HERE/'woods-io.for').read_text(encoding='ascii'))
    with (out/'text.dat').open('w',encoding='ascii',newline='\r\n') as f:
        for row in records(data):
            print(re.sub(r' (\d{19})',lambda m:sixbit(m).rjust(10),row),file=f)


if __name__ == '__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
