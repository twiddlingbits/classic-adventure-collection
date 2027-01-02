C     Five characters per 30-bit word. Match the build-time encoding.
      INTEGER FUNCTION ENCODE5(S)
      CHARACTER*5 S
      ENCODE5=0
      DO 10 I=5,1,-1
      K=ICHAR(S(I:I))
      IF(K.GE.97.AND.K.LE.122)K=K-32
      IF(K.LT.32.OR.K.GT.95)K=63
   10 ENCODE5=64*ENCODE5+K-32
      END

      SUBROUTINE UNPACK5(N,S)
      CHARACTER*5 S
      K=N
      DO 10 I=1,5
      S(I:I)=CHAR(MOD(K,64)+32)
   10 K=K/64
      END

      SUBROUTINE OUTPUT(WORDS,N)
      INTEGER WORDS(*)
      CHARACTER*70 LINE
      LINE=' '
      DO 10 I=1,N
   10 CALL UNPACK5(WORDS(I),LINE(5*I-4:5*I))
      WRITE(*,'(1X,A)') LINE(1:5*N)
      END

      SUBROUTINE GETIN(A,B,C,D)
      IMPLICIT INTEGER(A-Z)
      CHARACTER*20 LINE
      CHARACTER*10 FIRST,LAST
    1 READ(*,'(A)')LINE
      I=1
    2 IF(I.GT.20)GOTO 1
      IF(LINE(I:I).NE.' ')GOTO 3
      I=I+1
      GOTO 2
    3 J=INDEX(LINE(I:),' ')
      IF(J.EQ.0)J=22-I
      FIRST=LINE(I:I+J-2)
      I=I+J
      LAST=' '
    4 IF(I.GT.20)GOTO 7
      IF(LINE(I:I).NE.' ')GOTO 5
      I=I+1
      GOTO 4
    5 J=INDEX(LINE(I:),' ')
      IF(J.EQ.0)J=22-I
      LAST=LINE(I:I+J-2)
      IF(I+J.GT.20)GOTO 7
      IF(LINE(I+J:).EQ.' ')GOTO 7
      PRINT '(A)', ' PLEASE STICK TO 1- AND 2-WORD COMMANDS.'
      GOTO 1
    7 A=ENCODE5(FIRST(1:5))
      B=ENCODE5(FIRST(6:10))
      C=ENCODE5(LAST(1:5))
      D=ENCODE5(LAST(6:10))
      END

      SUBROUTINE A5TOA1(A,B,C,CHARS,LENG)
      IMPLICIT INTEGER(A-Z)
      DIMENSION CHARS(20)
      CHARACTER*20 LINE
      CHARACTER*5 TAIL
      LINE=' '
      CALL UNPACK5(A,LINE(1:5))
      CALL UNPACK5(B,LINE(6:10))
      CALL UNPACK5(C,TAIL)
      I=INDEX(LINE,' ')
      IF(TAIL(1:1).NE.'?'.AND.TAIL(1:1).NE.'"')I=I+1
      LINE(I:)=TAIL
      LENG=20
    1 IF(LENG.LE.1)GOTO 2
      IF(LINE(LENG:LENG).NE.' ')GOTO 2
      LENG=LENG-1
      GOTO 1
    2 DO 10 I=1,LENG
   10 CHARS(I)=ICHAR(LINE(I:I))
      END

C     Reproducible clock for the game's own random number generator.
      SUBROUTINE DATIME(D,T)
      INTEGER D,T,MINUTE
      DATA MINUTE/68/
      D=23
      T=MINUTE
      MINUTE=MINUTE+1
      END
