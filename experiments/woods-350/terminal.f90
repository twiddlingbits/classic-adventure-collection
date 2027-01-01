! PDP-10 console word packing for GNU Fortran with -fdefault-integer-8.
subroutine getin(word1, word1x, word2, word2x)
  implicit none
  integer :: word1, word1x, word2, word2x, i, j, k
  character(20) :: line, left, right
  character(8) :: word
  do
    flush(6)
    read(*,'(A)',end=99) line
    do i=1,len(line)
      k=iachar(line(i:i))
      if (k==9) line(i:i)=' '
      if (k>=97 .and. k<=122) line(i:i)=achar(k-32)
    end do
    line=adjustl(line)
    if (line==' ') cycle
    j=index(line,' ')
    if (j==0) j=21
    left=line(:j-1)
    right=' '
    if (j<20) right=adjustl(line(j+1:))
    if (index(trim(right),' ')==0) exit
    print '(A)', ' PLEASE STICK TO 1- AND 2-WORD COMMANDS.'
  end do
  word=left(:5)
  word1=transfer(word,0)
  word=left(6:10)
  word1x=transfer(word,0)
  word2=0
  word2x=0
  if (right/=' ') then
    word=right(:5)
    word2=transfer(word,0)
    word=right(6:10)
    word2x=transfer(word,0)
  end if
  return
99 stop
end

subroutine a5toa1(a,b,c,chars,leng)
  implicit none
  integer :: a, b, c, chars(20), leng, i
  character(8) :: first, last, tail, ch
  character(20) :: line
  first=transfer(a,first)
  last=transfer(b,last)
  tail=transfer(c,tail)
  line=trim(first(:5)//last(:5))
  if (tail(1:1)=='?' .or. tail(1:1)=='"') then
    line=trim(line)//tail
  else
    line=trim(line)//' '//tail
  end if
  leng=len_trim(line)
  do i=1,leng
    ch=line(i:i)
    chars(i)=transfer(ch,0)
  end do
end

! The game supplies its own RAN. Select a repeatable simulated clock for it.
subroutine datime(d,t)
  implicit none
  integer :: d,t
  integer, save :: minute=543
  logical, save :: first=.true.
  character(20) :: value
  if (first .and. command_argument_count()>0) then
    call get_command_argument(1,value)
    read(value,*) minute
  end if
  first=.false.
  d=23
  t=minute
  minute=minute+1
end
