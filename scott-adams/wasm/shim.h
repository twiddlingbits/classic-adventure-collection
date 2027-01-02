// ScottFree's curses subset. Both windows draw directly into the UAI grid.
#include <strings.h>
#include <stdint.h>
#include <stdarg.h>
#define sleep(a) ((void)0)
#define endwin() ((void)0)
static int room_drawn;
#define wrefresh(w) do { if((w)==&upper)room_drawn=1; } while(0)
#define getyx(w,row,col) ((row)=(w)->y,(col)=(w)->x)
#define mvwaddch(w,y,x,ch) (wmove(w,y,x)==0?waddch(w,ch):-1)
static char cmd[128],below[8192];
static int pending,advanced,key;
static uint32_t rseed=99;
#define rand() ((int)((rseed=rseed*1664525U+1013904223U)>>1))
__attribute__((import_module("host"),import_name("halt"),noreturn)) extern void halt(int);

enum { COLS=64, LINES=24 };
static char cells[LINES*COLS];
typedef struct { char *base; int height,y,x,scrollable; } WINDOW;
static WINDOW upper,lower;

static int wmove(WINDOW *w,int y,int x){
  if(y<0 || y>=w->height || x<0 || x>=COLS)return -1;
  w->y=y;w->x=x;
  return 0;
}
static void werase(WINDOW *w){
  memset(w->base,' ',w->height*COLS);
  wmove(w,0,0);
}
static void wclrtoeol(WINDOW *w){
  memset(w->base+w->y*COLS+w->x,' ',COLS-w->x);
}
// Keep only newly emitted output for UAI's text result. The grid itself
// includes command echoes, earlier replies and the current cursor.
static void append(const char *text){
  size_t used=strlen(below);
  strncat(below,text,sizeof below-used-1);
}
static void scroll(WINDOW *w){
  if(!w->scrollable)return;
  memmove(w->base,w->base+COLS,(w->height-1)*COLS);
  memset(w->base+(w->height-1)*COLS,' ',COLS);
  append("\n");
}
static int waddch(WINDOW *w,int ch){
  if(ch=='\r'){w->x=0;return 0;}
  if(ch=='\t'){
    int spaces=8-w->x%8;
    while(spaces--)if(waddch(w,' ')<0)return -1;
    return 0;
  }
  if(ch=='\n')wclrtoeol(w);
  else {
    w->base[w->y*COLS+w->x]=(ch>=32 && ch<=126)?ch:' ';
    if(w->x<COLS-1){w->x++;return 0;}
  }
  if(w->y<w->height-1)w->y++;
  else if(w->scrollable)scroll(w);
  else return -1;
  w->x=0;
  return 0;
}
static void wprintw(WINDOW *w,const char *fmt,...){
  char text[8192];
  va_list ap;va_start(ap,fmt);
  int n=vsnprintf(text,sizeof text,fmt,ap);
  va_end(ap);
  if(n<0 || n>=sizeof text)halt(5);
  if(w==&lower)append(text);
  for(int i=0;i<n;i++)if(waddch(w,text[i])<0)break;
}
static int wgetch(WINDOW *w){
  if(!pending || key>=sizeof cmd)halt(6);
  if(cmd[key])return cmd[key++];
  pending=0;
  return '\n';
}
