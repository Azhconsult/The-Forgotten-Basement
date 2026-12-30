// CPU review of Godot mesh/pose stream. No window server. BGRA output for ffmpeg.
// Uses Cairo's stable C ABI for text, line effects and the PNG dummy.
#include <algorithm>
#include <cassert>
#include <cmath>
#include <cstdio>
#include <string>
#include <vector>
#include <cstdint>
using namespace std;
extern "C" {
void cairo_rectangle(void*,double,double,double,double),cairo_clip(void*);
void *cairo_image_surface_create_for_data(unsigned char*,int,int,int,int);
void *cairo_image_surface_create_from_png(const char*);
void *cairo_create(void*);
void cairo_surface_flush(void*),cairo_surface_mark_dirty(void*),cairo_save(void*),cairo_restore(void*),cairo_paint(void*),cairo_stroke(void*),cairo_fill(void*);
void cairo_set_source_rgba(void*,double,double,double,double),cairo_translate(void*,double,double),cairo_scale(void*,double,double),cairo_move_to(void*,double,double),cairo_line_to(void*,double,double),cairo_set_line_width(void*,double),cairo_arc(void*,double,double,double,double,double);
void cairo_set_source_surface(void*,void*,double,double),cairo_set_font_size(void*,double),cairo_select_font_face(void*,const char*,int,int),cairo_text_extents(void*,const char*,double*),cairo_show_text(void*,const char*);
}
struct V {
 float x,y,z;
 V operator*(float f)const{return {x*f,y*f,z*f};}
 V operator+(V v)const{return {x+v.x,y+v.y,z+v.z};}
 V operator-(V v)const{return {x-v.x,y-v.y,z-v.z};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
};
struct Matrix{V x,y,z,o;V rotate(V p){return x*p.x+y*p.y+z*p.z;}};
struct RGBA{float r,g,b,a;};
struct Mesh {vector<V> vertex,normal; vector<RGBA> color;vector<int> bone,index;vector<float> weight;};
template<class T> T read1(){T v; if(fread(&v,sizeof(T),1,stdin)!=1)exit(3);return v;}
template<class T>void load(vector<T>&v,int n){v.resize(n);if((int)fread(v.data(),sizeof(T),n,stdin)!=n)exit(4);}
string label(){int size=read1<int>();string s(size,' ');if((int)fread(s.data(),1,size,stdin)!=size)exit(5);return s;}
constexpr int W=1536,H=864;
uint32_t image[W*H],back[W*H];
float depth[W*H];
float zoom,ox,oy;
void*canvas;void*dummy;
string title,subtitle;
vector<Mesh> meshes(128);
inline int u8(float a){return clamp(int(a*255),0,255);}
inline uint32_t rgb(V c){return 0xff000000|(u8(c.x)<<16)|(u8(c.y)<<8)|u8(c.z);}
inline float smooth(float u){u=clamp(u,0.f,1.f);return u*u*(3-2*u);}
void backdrop(){
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  float u=fabs(x-W*.5f)/H-.385f,v=float(y)/H-.44f;
  float g=expf(-4.3f*(u*u+v*v)),grain=(rand()%25-12)*.00083f;
  V a={.128,.074,.11},b={.92,.687,.445};
  float shadow=expf(-u*u*22-(v-.345f)*(v-.345f)*450);
  back[y*W+x]=rgb((a+(b-a)*g+V{grain,grain,grain})*(1-.45f*shadow));
 }
}
void text(const string&s,float y,int size,V col){
 double ext[6];cairo_select_font_face(canvas,"DejaVu Sans",0,1);cairo_set_font_size(canvas,size);
 cairo_text_extents(canvas,s.c_str(),ext);double x=(W-ext[2])*.5-ext[0];
 for(int j=1;j>=0;j--){
  if(j)cairo_set_source_rgba(canvas,.07,.03,.075,.94);else cairo_set_source_rgba(canvas,col.x,col.y,col.z,1);
  cairo_move_to(canvas,x,y+j*3);cairo_show_text(canvas,s.c_str());
 }
}
struct Vertex{V p,c;};
void triangle(Vertex a,Vertex b,Vertex c){
 auto p=a.p;auto u=b.p-p,v=c.p-p;
 float det=u.x*v.y-u.y*v.x;
 if(fabs(det)<.001f)return;
 int l=max(0,(int)ceilf(min({p.x,b.p.x,c.p.x}))),r=min(W-1,int(max({p.x,b.p.x,c.p.x})));
 int top=max(0,(int)ceilf(min({p.y,b.p.y,c.p.y}))),bot=min(H-1,int(max({p.y,b.p.y,c.p.y})));
 float inv=1/det;
 for(int y=top;y<=bot;y++){
  float f=(l-p.x)*v.y-(y-p.y)*v.x,h=(y-p.y)*u.x-(l-p.x)*u.y;
  for(int x=l;x<=r;x++,f+=v.y,h-=u.y){
   float m=f*inv,n=h*inv;
   if(m<0||n<0||m+n>1)continue;
   float z=p.z+m*u.z+n*v.z; int k=y*W+x;
   if(z<depth[k])continue;
   depth[k]=z;image[k]=rgb(a.c*(1-m-n)+b.c*m+c.c*n);
  }
 }
}
void draw(Mesh&m){
 int n=read1<int>();vector<Matrix> bones;load(bones,n);
 vector<Vertex> screen(m.vertex.size());
 for(size_t j=0;j<screen.size();j++){
  V p={},normal={};
  if(m.bone.empty()){p=bones[0].rotate(m.vertex[j])+bones[0].o;normal=bones[0].rotate(m.normal[j]);}
  else for(int k=0;k<4;k++){
   int t=j*4+k;float w=m.weight[t];if(w<.00001f)continue;
   Matrix &b=bones.at(m.bone[t]);p=p+(b.rotate(m.vertex[j])+b.o)*w;normal=normal+b.rotate(m.normal[j])*w;
  }
  normal=normal*(1/sqrtf(max(.00001f,normal.dot(normal))));
  float l=normal.dot({-.443,.663,.603}),key=.48*smooth((l-.06)/.08)+.52*smooth((l+.6)/1.53);
  float edge=.71+.29*smooth((normal.z-.08)/.34),rim=powf(1-clamp(normal.z,0.f,1.f),2.35)*(.04+.24*key);
  auto col=m.color[j];V color={powf(col.r,.455f)*(.64f+.45f*key),powf(col.g,.455f)*(.53f+.52f*key),powf(col.b,.455f)*(.55f+.44f*key)};
  screen[j]={{W*.5f+p.x*zoom,H*.5f-p.y*zoom,p.z},color*edge+V{1,.61,.36}*rim};
 }
 for(size_t j=0;j<m.index.size();j+=3)triangle(screen[m.index[j]],screen[m.index[j+1]],screen[m.index[j+2]]);
}
void outline(){
 int radius=clamp(int(zoom*.013),2,5);
 for(int y=radius;y<H-radius;y++)for(int x=radius;x<W-radius;x++){
  int i=y*W+x;float z=depth[i];if(z<=-90)continue;
  for(int d:{radius,-radius,W*radius,-W*radius}){
   if(depth[i+d]<z-.107f)image[i+d]=0xff261421;
  }
 }
}
int main(int argc,char**argv){
 backdrop();
 auto surface=cairo_image_surface_create_for_data((unsigned char*)image,0,W,H,W*4);
 canvas=cairo_create(surface);dummy=cairo_image_surface_create_from_png("models/Decoy.png");
 auto seals=cairo_image_surface_create_from_png("models/Seals.png");
 bool ink=false;
 for(;;){
  int type=read1<int>();if(!type)break;
  if(type==1){
   auto&m=meshes.at(read1<int>());int n=read1<int>(),i=read1<int>(),skin=read1<int>();
   load(m.vertex,n);load(m.normal,n);load(m.color,n);if(skin){load(m.bone,4*n);load(m.weight,4*n);}load(m.index,i);
  }else if(type==2)draw(meshes.at(read1<int>()));
  else if(type==3){
   zoom=H/read1<float>();title=label();subtitle=label();
   copy(back,back+W*H,image);fill(depth,depth+W*H,-100.f);ink=false;
  }else if(type==4||type==5){
   if(!ink){outline();cairo_surface_mark_dirty(surface);ink=true;}
   if(type==4){auto o=read1<V>();ox=W*.5f+o.x*zoom;oy=H*.5f-o.y*zoom;}
   else{
    text(string(argc>1?argv[1]:"H3")+"    /    "+title,68,39,{1,.84,.52});
    text(subtitle,H-40,31,{1,.95,.83});
    cairo_surface_flush(surface);if(fwrite(image,4,W*H,stdout)!=W*H)break;
   }
  }else if(type==10){
   int n=read1<int>();auto c=read1<RGBA>();
   cairo_save(canvas);cairo_translate(canvas,ox,oy);cairo_scale(canvas,zoom,zoom);
   cairo_set_source_rgba(canvas,c.r,c.g,c.b,c.a);
   for(int j=0;j<n;j++){float x=read1<float>(),y=read1<float>();
    if(j)cairo_line_to(canvas,x,y);else cairo_move_to(canvas,x,y);}
   cairo_fill(canvas);cairo_restore(canvas);
  }else if(type>=6&&type<=9){
   float x=read1<float>(),y=read1<float>(),a=read1<float>(),b=read1<float>();
   auto c=read1<RGBA>();float w=read1<float>();
   cairo_save(canvas);cairo_translate(canvas,ox,oy);cairo_scale(canvas,zoom,zoom);
   cairo_set_source_rgba(canvas,c.r,c.g,c.b,c.a);
   if(type==6){cairo_set_line_width(canvas,w);cairo_move_to(canvas,x,y);cairo_line_to(canvas,a,b);cairo_stroke(canvas);}
   if(type==7){cairo_arc(canvas,x,y,w,0,6.28319);cairo_fill(canvas);}
   if(type==8){cairo_translate(canvas,x,y);cairo_scale(canvas,a/1280,b/1280);cairo_set_source_surface(canvas,dummy,0,0);cairo_paint(canvas);}
   if(type==9){cairo_translate(canvas,x,y);cairo_scale(canvas,a/128,b/128);cairo_rectangle(canvas,0,0,128,128);cairo_clip(canvas);cairo_set_source_surface(canvas,seals,-w,0);cairo_paint(canvas);}
   cairo_restore(canvas);
  }else {fprintf(stderr,"Unknown opcode %d\n",type);return 1;}
 }
}
