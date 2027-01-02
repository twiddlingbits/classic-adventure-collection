"""Build and play the supplied PDP-10 Adventure 350 archive with GNU Fortran."""
import argparse
import hashlib
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile

HERE = Path(__file__).resolve().parent
LOCAL = HERE.parents[1] / ".local"
OUT = LOCAL / "woods-350"
PROGRAM = "woods.exe" if os.name == "nt" else "woods"
ARCHIVE = "2516489a5ae78627c3f51a2ed2aed91cde7bf831f5d02f769a3a80499ec73c19"


def packed(word):
    """Preserve a five-character word in a little-endian 64-bit INTEGER."""
    return int.from_bytes(word[:5].ljust(8).encode("ascii"), "little")


def records(data):
    section = None
    for line in data.splitlines():
        if not line:
            continue
        if section is None:
            section = int(line)
            yield f"{section:9}"
            continue
        number, _, value = line.partition("\t")
        if section in (1, 2, 4, 5, 6, 10, 12):
            # In section 4 the first five characters alone form a vocabulary key.
            length = 5 if section == 4 else 75
            yield f"{int(number):9}" + "".join(
                f"{packed(value[i:i + 5]):20}" for i in range(0, length, 5)
            )
        else:
            yield "".join(f"{int(i):9}" for i in line.split())
        if int(number) == -1:
            section = None


def statements(source):
    """Combine DEC tab continuations into free-form statements."""
    lines = []
    for line in source.splitlines():
        if not line.strip() or line.startswith("C"):
            continue
        label, text = line.split("\t", 1)
        if not label and text[0].isdigit():
            lines[-1] += text[1:].strip()
        else:
            lines.append(f"{label} {text.strip()}".lstrip())
    return lines


def translate(main, lib):
    # Use the supplied game, messages, vocabulary, object routines and RAN.
    # Replace PDP-10 console and time I/O. Leave out mainframe administration.
    def between(first, last):
        return lib[lib.index(first):lib.index(last)]

    source = "\n".join([
        main,
        lib[:lib.index("\tSUBROUTINE GETIN")],
        between("\tLOGICAL FUNCTION YES(", "\tSUBROUTINE A5TOA1"),
        between("\tINTEGER FUNCTION VOCAB", "C  WIZARDRY ROUTINES"),
        between("\tINTEGER FUNCTION RAN", "\tSUBROUTINE DATIME"),
        lib[lib.index("\tSUBROUTINE BUG"):],
    ])
    lines = statements(source)
    # No mainframe core image to save, or enforced opening hours.
    begin = lines.index("8300 SPK=201")
    end = lines.index("CALL HOURS", begin)
    lines[begin:end + 1] = [
        "8300 PRINT '(A)', ' SUSPEND IS UNAVAILABLE IN THIS LOCAL BUILD.'",
        "8305 GOTO 2012",
        "8310 PRINT '(A)', ' THE CAVE IS ALWAYS OPEN.'",
    ]
    replacements = {
        "CALL IFILE(1,'TEXT')": "OPEN(1,FILE='woods.dat',STATUS='OLD',ACTION='READ')",
        "1 DEMO=START(0)": "1 DEMO=.FALSE.\nSAVED=-1",
        "COMMON /TXTCOM/ RTEXT": "COMMON /TXTCOM/ RTEXT,LINES(9650)",
        "FORMAT(G)": "FORMAT(I9)",
        "FORMAT(1G,15A5)": "FORMAT(I9,15I20)",
        "FORMAT(99G)": "FORMAT(99I9)",
        "FORMAT(G,A5)": "FORMAT(I9,I20)",
    }
    for line in lines:
        if (line in ("CALL POOF", "PAUSE 'INIT DONE'", "CALL MOTD(.FALSE.)", "TYPE 1000")
                or line.endswith("CALL MAINT") or line.startswith("TYPE 1999,")):
            continue
        if line.startswith("LOGICAL TOTING,"):
            yield "EXTERNAL RAN"
        # DEC's dwarf-travel test assumes short-circuit evaluation. GNU
        # Fortran can evaluate TK(0) or COND(message) in discarded branches.
        guard = "IF(NEWLOC.GT.300.OR.NEWLOC.LT.15.OR."
        if line.startswith(guard):
            yield "IF(NEWLOC.GT.300.OR.NEWLOC.LT.15)GOTO 6014"
            line = "IF(" + line.removeprefix(guard).replace("TK(J-1)", "TK(MAX(1,J-1))")
        if line.startswith(("8300 PRINT ", "8310 PRINT ")):
            yield line
        elif line in replacements:
            yield replacements[line]
        elif re.match(r"^\d+ FORMAT\s*\(", line):
            label, fmt = line.split(" ", 1)
            yield f"{label} {replacements.get(fmt, fmt)}"
        else:
            line = re.sub(r"'([^']*)'", lambda m: str(packed(m[1])), line)
            line = re.sub(r"\bTYPE (\d+)", r"PRINT \1", line)
            line = re.sub(r"(ATAB\(TABNDX\)|ID)\.XOR\.(\d+)", r"IEOR(\1,\2)", line)
            line = line.replace("(COND(L).AND.SHIFT(1,N))", "IAND(COND(L),ISHFT(1,N))")
            yield line.replace("SHIFT(1,K)", "ISHFT(1,K)")


def build(archive, compiler):
    if sys.byteorder != "little":
        raise SystemExit("This port requires a little-endian target.")
    tool = shutil.which(compiler)
    if not tool:
        raise SystemExit("GNU Fortran not found. Set --compiler to gfortran.")
    tool = Path(tool).resolve()
    env = dict(os.environ, PATH=str(tool.parent) + os.pathsep + os.environ["PATH"])
    with archive.open("rb") as file:
        if hashlib.file_digest(file, "sha256").hexdigest() != ARCHIVE:
            raise SystemExit("Expected the reviewed adv350-pdp10.tar.gz archive. SHA-256 mismatch.")
        file.seek(0)
        with tarfile.open(fileobj=file, mode="r:gz") as tar:
            main, lib, data = [
                tar.extractfile("adv350-pdp10/" + name).read().decode("ascii")
                for name in ("adven.f4", "advn2.f4", "adven.dat")
            ]
    OUT.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=OUT) as staging:
        stage = Path(staging)
        (stage / "woods.f90").write_text("\n".join(translate(main, lib)) + "\n", encoding="ascii")
        (stage / "woods.dat").write_text("\n".join(records(data)) + "\n", encoding="ascii")
        options = ["-std=legacy", "-fdefault-integer-8", "-ffree-line-length-none",
                   "-fno-automatic", "-finit-local-zero", "-fcheck=bounds", "-O0"]
        if os.name == "nt":
            options += ["-static", "-Wl,--no-insert-timestamp"]
        subprocess.run([tool, *options, "woods.f90", HERE / "terminal.f90", "-o", PROGRAM],
                       cwd=stage, env=env, check=True)
        for name in ("woods.dat", "woods.f90", PROGRAM):
            (stage / name).replace(OUT / name)
    print("Built", OUT / PROGRAM)


def replay(commands, minute, *expected):
    result = subprocess.run([OUT / PROGRAM, str(minute)], cwd=OUT, input="\n".join(commands) + "\n",
                            capture_output=True, encoding="ascii", timeout=12, check=True)
    text = " ".join(result.stdout.split())
    if "FATAL ERROR" in text or result.stderr.strip():
        raise SystemExit(f"Game error: {result.stderr} {text[-200:]}")
    for fragment in expected:
        if fragment not in text:
            raise SystemExit(f"Missing {fragment!r}. Output ended with {text[-200:]}")
    return hashlib.sha256(text.encode("ascii")).hexdigest()


def verify(routes):
    for response, score in [("yes", 27), ("no", 32)]:
        replay([response, "score", "no"], 543, "WOULD YOU LIKE INSTRUCTIONS?",
               f"SCORE {score} OUT OF A POSSIBLE 350")
    replay(["no", "watzz", "enter building", "take lamp", "inventory", "one two three",
            "quit", "yes"], 543, 'I DON\'T KNOW THE WORD "WATZZ"', "INSIDE A BUILDING",
           "BRASS LANTERN", "1- AND 2-WORD COMMANDS", "YOU SCORED")
    replay(["no", "suspend", "hours", "quit", "yes"], 543,
           "SUSPEND IS UNAVAILABLE", "THE CAVE IS ALWAYS OPEN.", "YOU SCORED")
    print("Opening, instructions, inventory, score, invalid commands and quit passed.")
    if routes is None:
        return
    short = (routes / "woods.in").read_text("ascii").splitlines()
    full = (routes / "full.in").read_text("ascii").splitlines()
    # Independently recorded reference transcripts, whitespace folded from
    # the welcome question onward. Never ship the private recordings.
    partial = replay(short, 543, "DRIVES THE SNAKE AWAY", "CRYSTAL BRIDGE NOW SPANS",
                     "YOU SCORED 81 OUT OF A POSSIBLE 350, USING 49 TURNS.")
    final_game = replay(full, 68, "YOU SCORED 350 OUT OF A POSSIBLE 350, USING 344 TURNS.",
                        "ADVENTURER GRANDMASTER!")
    if partial != "5cc5c90dd90688206bf63b5b95677ad2412421fd7717e9effa0db968cb197ab4":
        raise SystemExit("The 49-turn transcript differs from the GNU Fortran study.")
    if final_game != "5f1b3734df70eab3baff35e0c034dcad3744be52b58b51200953c128810545fe":
        raise SystemExit("The 344-turn transcript differs from the GNU Fortran study.")
    print("81/350 in 49 turns and Grandmaster 350/350 in 344 turns passed.")
    for final, score in [("SW,TAKE ROD,BLAST", 330), ("SW,TAKE ROD,DROP ROD,NE,BLAST", 335),
                         ("WAKE DWARF", 315), ("BREAK MIRROR", 315), ("QUIT,YES", 311)]:
        replay(full[:-6] + final.split(","), 68, f"YOU SCORED {score} OUT OF A POSSIBLE 350")
    print("All five alternative endings passed.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    actions = parser.add_subparsers(dest="action", required=True)
    make = actions.add_parser("build")
    make.add_argument("archive", type=Path)
    make.add_argument("--compiler", default="gfortran")
    test = actions.add_parser("verify")
    test.add_argument("--routes", type=Path, help="Folder containing woods.in and full.in")
    actions.add_parser("play")
    args = parser.parse_args()
    if args.action == "build":
        build(args.archive, args.compiler)
    elif not (OUT / PROGRAM).is_file():
        raise SystemExit("Run build first.")
    elif args.action == "verify":
        verify(args.routes)
    else:
        raise SystemExit(subprocess.call([OUT / PROGRAM], cwd=OUT))


if __name__ == "__main__":
    main()
