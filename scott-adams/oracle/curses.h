/* Headless I/O for a separately built ScottFree 1.14 reference.
   Only for the short, generated ASCII commands in this directory. */
#include <time.h>
#include <signal.h>
#ifdef _WIN32
#define strcasecmp _stricmp
#define strncasecmp _strnicmp
#define getpid() 0
#define getuid() 0
#else
#include <strings.h>
#include <unistd.h>
#endif

#define signal(a,b) ((void)0)
#define sleep(t) ((void)0)
typedef FILE WINDOW;
#define initscr() ((void)0)
#define endwin() ((void)0)
#define newwin(h,w,y,x) stdout
#define scrollok(w,f) ((void)0)
#define leaveok(w,f) ((void)0)
#define idlok(w,f) ((void)0)
#define noecho() ((void)0)
#define cbreak() ((void)0)
#define werase(w) ((void)0)
#define wmove(w,y,x) ((void)0)
#define wclrtoeol(w) ((void)0)
#define wrefresh(w) ((void)0)
#define waddch(w,c) ((void)0)
#define mvwaddch(w,y,x,c) ((void)0)
#define getyx(w,y,x) ((y)=0,(x)=0)
#define wprintw(w,...) printf(__VA_ARGS__)
#define scroll(w) putchar('\n')

/* Separate the opening and each reply without relying on prompt wording. */
static int input_char(void) {
    int c = getchar();
    if (c == EOF) exit(2);
    if (c == '\n') putchar('\036');
    return c;
}
#define wgetch(w) input_char()
