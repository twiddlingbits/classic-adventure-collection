// The test fixture has ten objects. Save only game state, never memory addresses.
unsigned char data[4096];
int stash[66];
#define API(name) __attribute__((export_name(#name)))
API(bytes) void* bytes(void){return data;}
API(request) void* request(void){return cmd;}
API(top) void* top(void){return above;}
API(bottom) void* bottom(void){return below;}
API(setup) void setup(int len){
 Width=64; TopHeight=11; BottomHeight=13; Top=(void*)1;Bottom=(void*)2;
 Options=TRS80_STYLE; DisplayUp=1;
 FILE *f=fmemopen(data,len,"r");
 if(!f)halt(3);
 LoadDatabase(f,0);fclose(f);OutReset();
 if(GameHeader.NumItems!=9) halt(4);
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
