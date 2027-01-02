// Headless ScottFree driver for reviewed text databases.
#include <strings.h>
#include <stdint.h>
#define signal(a,b) ((void)0)
#define sleep(a) ((void)0)
#define WINDOW void
#define endwin() ((void)0)
#define wmove(w,y,x) ((void)0)
#define wrefresh(w) ((void)0)
#define wclrtoeol(w) ((void)0)
#define scroll(w) wprintw(w,"\n")
static void remember_room(void);
#define werase(w) (remember_room(),above[0]=0)
#define wprintw(w,...) write_to(w==Top?above:below,__VA_ARGS__)
static char above[8192],below[8192],cmd[128];
static int pending=0,advanced=0;
static uint32_t rseed=99;
#define rand() ((int)((rseed=rseed*1664525U+1013904223U)>>1))
__attribute__((import_module("host"),import_name("halt"),noreturn)) extern void halt(int);
#include <stdarg.h>
static void write_to(char *p,const char *fmt,...) {
  va_list ap; va_start(ap,fmt);
  int len=strlen(p);
  vsnprintf(p+len,8192-len,fmt,ap);
  va_end(ap);
}
