// The fixed part has 8 scalars plus 16 triples. Each item has a location byte.
unsigned char data[65536];
int stash[56+256];
#define API(name) __attribute__((export_name(#name)))
API(grid) char* grid(void){return cells;}
API(cursor) int cursor(void){return (TopHeight+Bottom->y)*COLS+Bottom->x;}
API(resume) void resume(int at){
 if(wmove(Bottom,at/COLS-TopHeight,at%COLS)<0)halt(7);
}
API(roomDrawn) int roomDrawn(void){return room_drawn;}
API(accepted) int accepted(void){return advanced;}
API(bytes) void* bytes(void){return data;}
API(request) void* request(void){return cmd;}
API(bottom) void* bottom(void){return below;}
API(setup) void setup(int len){
 if(len<1 || len>sizeof data) halt(2);
 Width=COLS; TopHeight=11; BottomHeight=LINES-TopHeight;
 upper=(WINDOW){cells,TopHeight,0,0,0};
 lower=(WINDOW){cells+TopHeight*COLS,BottomHeight,0,0,1};
 Top=&upper;Bottom=&lower;
 werase(Top);werase(Bottom);
 Options=TRS80_STYLE; DisplayUp=1;
 FILE *f=fmemopen(data,len,"r");
 if(!f)halt(3);
 LoadDatabase(f,0);fclose(f);OutReset();
 if(GameHeader.NumItems<9 || GameHeader.NumItems>255) halt(4);
}
API(begin) void begin(void){banner();Look();cycle(1);}
API(move) void move(void){below[0]=0;pending=1;cycle(0);}
API(state) int* state(int reading){
 int p=0;
 #define FIELD(x) do { if(reading) x=stash[p++];else stash[p++]=x; }while(0)
 FIELD(BitFlags);FIELD(CurrentCounter);FIELD(SavedRoom);FIELD(MyLoc);FIELD(GameHeader.LightTime);FIELD(rseed);FIELD(Redraw);FIELD(OutputPos);
 for(int i=0;i<16;i++){FIELD(Counters[i]);FIELD(RoomSaved[i]);FIELD(NounText[i]);}
 for(int i=0;i<=GameHeader.NumItems;i++){FIELD(Items[i].Location);}
 return stash;
}
