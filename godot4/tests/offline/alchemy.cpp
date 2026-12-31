// Diagnostic replay for headless machines. Read Godot draw calls in emission order.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <string>
#include <cstdint>
using namespace std;
extern "C" {
void cairo_rectangle(void*,double,double,double,double),cairo_clip(void*),cairo_rotate(void*,double),cairo_paint_with_alpha(void*,double);
void *cairo_image_surface_create_for_data(unsigned char*,int,int,int,int);
void *cairo_image_surface_create_from_png(const char*);
void *cairo_create(void*);
void cairo_surface_flush(void*),cairo_surface_mark_dirty(void*),cairo_save(void*),cairo_restore(void*),cairo_stroke(void*),cairo_fill(void*);
void cairo_set_source_rgba(void*,double,double,double,double),cairo_translate(void*,double,double),cairo_scale(void*,double,double),cairo_move_to(void*,double,double),cairo_line_to(void*,double,double),cairo_set_line_width(void*,double),cairo_arc(void*,double,double,double,double,double);
void cairo_set_source_surface(void*,void*,double,double),cairo_set_font_size(void*,double),cairo_select_font_face(void*,const char*,int,int),cairo_text_extents(void*,const char*,double*),cairo_show_text(void*,const char*);
}
constexpr int W=1536,H=864;
uint32_t image[W*H],bg[W*H];
template<class T> T get(){T n;if(fread(&n,sizeof n,1,stdin)!=1)exit(2);return n;}
float number(){return get<float>();}
void *c;
void ink(){float r=number(),g=number(),b=number(),a=number();cairo_set_source_rgba(c,r,g,b,a);}
int main(){
 auto s=cairo_image_surface_create_for_data((unsigned char*)image,0,W,H,W*4);
 c=cairo_create(s);cairo_scale(c,W/960.,H/540.);
 void* tex[4];int i=0;
 for(auto f:{"Elements","atlas","larva","wings"})tex[i++]=cairo_image_surface_create_from_png(("assets/"+string(f)+".png").c_str());
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  double d=exp(-pow((x-.44*W)/580.,2)-pow((y-.51*H)/345.,2));
  int z=int(d*47+rand()%4);
  bg[y*W+x]=0xff000000|((25+z)<<16)|((16+z*3/4)<<8)|(30+z);
 }
 cairo_select_font_face(c,"DejaVu Sans",0,1);
 for(;;){
  auto op=get<int>();
  if(!op)break;
  cairo_save(c);
  if(op==7){copy(bg,bg+W*H,image);cairo_surface_mark_dirty(s);}
  else if(op==8){cairo_surface_flush(s);if(fwrite(image,4,W*H,stdout)!=W*H)return 3;}
  else if(op==4){
   int id=int(number());float x=number(),y=number(),u=number(),v=number(),w=number(),h=number(),a=number(),b=number(),t=number(),alpha=number();
   cairo_translate(c,x,y);cairo_rotate(c,t);cairo_scale(c,a,b);cairo_translate(c,-w/2.,-h/2.);
   cairo_rectangle(c,0,0,w,h);cairo_clip(c);cairo_set_source_surface(c,tex[id],-u,-v);cairo_paint_with_alpha(c,alpha);
  }else if(op==5){
   float x=number(),y=number(),size=number();ink();string label(get<int>(),' ');
   if(fread(label.data(),1,label.size(),stdin)!=label.size())return 4;
   double z[6];cairo_set_font_size(c,size);cairo_text_extents(c,label.c_str(),z);x-=z[4]/2.;
   cairo_save(c);cairo_set_source_rgba(c,.08,.05,.10,.93);
   for(int k=0;k<8;k++){cairo_move_to(c,x+1.3*cos(k*.785),y+1.3*sin(k*.785));cairo_show_text(c,label.c_str());}
   cairo_restore(c);cairo_move_to(c,x,y);cairo_show_text(c,label.c_str());
  }else if(op==6){
   int n=int(number());ink();
   for(int k=0;k<n;k++){float x=number(),y=number();if(k)cairo_line_to(c,x,y);else cairo_move_to(c,x,y);}
   cairo_fill(c);
  }else if(op==2){
   float x=number(),y=number(),r=number();ink();cairo_arc(c,x,y,r,0,6.283185);cairo_fill(c);
  }else if(op==1||op==3){
   float x=number(),y=number(),a=number(),b=number(),w=number();ink();
   if(op==1){cairo_move_to(c,x,y);cairo_line_to(c,a,b);}else cairo_rectangle(c,x,y,a,b);
   if(w>0){cairo_set_line_width(c,w);cairo_stroke(c);}else cairo_fill(c);
  }else return 6;
  cairo_restore(c);
 }
}
