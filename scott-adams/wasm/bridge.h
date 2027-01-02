// The fixed part has 8 scalars plus 16 triples. Each item has a location byte.
unsigned char data[65536];
int stash[56+256];
static int shown[2+256];
static void remember_room(void){
  shown[0]=MyLoc;
  shown[1]=BitFlags;
  for(int i=0;i<=GameHeader.NumItems;i++)shown[2+i]=Items[i].Location;
}
#define API(name) __attribute__((export_name(#name)))
API(shownRoom) int* shownRoom(void){return shown;}
API(accepted) int accepted(void){return advanced;}
API(bytes) void* bytes(void){return data;}
API(request) void* request(void){return cmd;}
API(top) void* top(void){return above;}
API(bottom) void* bottom(void){return below;}
API(setup) void setup(int len){
 if(len<1 || len>sizeof data) halt(2);
 Width=64; TopHeight=11; BottomHeight=13; Top=(void*)1;Bottom=(void*)2;
 Options=TRS80_STYLE; DisplayUp=1;
 FILE *f=fmemopen(data,len,"r");
 if(!f)halt(3);
 LoadDatabase(f,0);fclose(f);OutReset();
 if(GameHeader.NumItems<9 || GameHeader.NumItems>255) halt(4);
}
API(begin) void begin(void){Look();cycle(1);}
API(move) void move(void){below[0]=0;pending=1;cycle(0);}
API(state) int* state(int reading){
 int p=0;
 #define FIELD(x) do { if(reading) x=stash[p++];else stash[p++]=x; }while(0)
 FIELD(BitFlags);FIELD(CurrentCounter);FIELD(SavedRoom);FIELD(MyLoc);FIELD(GameHeader.LightTime);FIELD(rseed);FIELD(Redraw);FIELD(OutputPos);
 for(int i=0;i<16;i++){FIELD(Counters[i]);FIELD(RoomSaved[i]);FIELD(NounText[i]);}
 for(int i=0;i<=GameHeader.NumItems;i++){FIELD(Items[i].Location);}
 return stash;
}
