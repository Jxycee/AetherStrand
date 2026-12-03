using System;
using System.Collections.Generic;

namespace AetherStrand.V2
{
    // Runtime mirror of triangleSurface.ts: double BVH and angle-weighted closest-feature signs.
    [Serializable] public sealed class RealHeadSource
    {
        public double[] Vertices;
        public int[] Indices;
        public int[] Caps;
        public Vector3d Scale, Offset;
        public int Winding;
        [NonSerialized] private RealHeadSurface surface;
        [NonSerialized] private RealHeadSurface solidSurface;
        public double Distance(Vector3d p, double band, bool solid=false)
        {
            if(solid && solidSurface==null)
            {
                var indices=new int[Indices.Length+(Caps?.Length??0)];Array.Copy(Indices,indices,Indices.Length);
                if(Caps!=null)Array.Copy(Caps,0,indices,Indices.Length,Caps.Length);
                solidSurface=new RealHeadSurface(Vertices,indices,Winding);
            }
            if (!solid && surface == null) surface = new RealHeadSurface(Vertices, Indices, Winding);
            var selected=solid?solidSurface:surface;
            double maxScale=Math.Max(Scale.x,Math.Max(Scale.y,Scale.z));
            var hp=new Vector3d(-p.x*Scale.x+Offset.x,p.y*Scale.y+Offset.y,p.z*Scale.z+Offset.z);
            return selected.IsNear(hp,band*maxScale)?selected.Distance(hp)/maxScale:band;
        }
    }
    internal sealed class RealHeadSurface
    {
        private struct Box
        {
            public Vector3d Min, Max;
            public static Box Empty => new Box { Min = new Vector3d(double.PositiveInfinity, double.PositiveInfinity, double.PositiveInfinity), Max = new Vector3d(double.NegativeInfinity, double.NegativeInfinity, double.NegativeInfinity) };
            public void Extend(Vector3d p)
            {
                Min = new Vector3d(Math.Min(Min.x,p.x),Math.Min(Min.y,p.y),Math.Min(Min.z,p.z));
                Max = new Vector3d(Math.Max(Max.x,p.x),Math.Max(Max.y,p.y),Math.Max(Max.z,p.z));
            }
            public double Distance2(Vector3d p)
            {
                double x=Math.Max(0,Math.Max(Min.x-p.x,p.x-Max.x)),y=Math.Max(0,Math.Max(Min.y-p.y,p.y-Max.y)),z=Math.Max(0,Math.Max(Min.z-p.z,p.z-Max.z));
                return x*x+y*y+z*z;
            }
        }
        private sealed class Triangle { public int Id,A,B,C; public Box Box; public Vector3d Normal; }
        private sealed class Node { public Box Box; public Triangle[] Triangles; public Node Left,Right; }
        private readonly Vector3d[] points, corners;
        private readonly int[] welded;
        private readonly Dictionary<(int,int),Vector3d> edges = new Dictionary<(int,int),Vector3d>();
        private readonly Node tree;
        private readonly int winding;
        private static Vector3d N(Vector3d v) => v.Length>1e-5?v*(1/v.Length):default;
        private (int,int) Edge(int a,int b) { a=welded[a];b=welded[b];return a<b?(a,b):(b,a); }
        private static double Axis(Vector3d p,int a) => a==0?p.x:a==1?p.y:p.z;
        public RealHeadSurface(double[] vertices,int[] indices,int sign)
        {
            if (sign!=1&&sign!=-1 || vertices==null || vertices.Length%3!=0 || indices==null || indices.Length%3!=0) throw new ArgumentException("Invalid real-head exact surface");
            winding=sign;points=new Vector3d[vertices.Length/3];corners=new Vector3d[points.Length];welded=new int[points.Length];
            var first=new Dictionary<(double,double,double),int>();
            for(int i=0;i<points.Length;i++)
            {
                var p=new Vector3d(vertices[i*3],vertices[i*3+1],vertices[i*3+2]);points[i]=p;
                var key=(p.x,p.y,p.z);if(!first.TryGetValue(key,out int v)){v=i;first[key]=i;}welded[i]=v;
            }
            var triangles=new List<Triangle>();
            for(int i=0;i<indices.Length;i+=3)
            {
                int a=indices[i],b=indices[i+1],c=indices[i+2];
                if(a<0||b<0||c<0||a>=points.Length||b>=points.Length||c>=points.Length)throw new ArgumentException("Invalid real-head triangle");
                var n=Vector3d.Cross(points[b]-points[a],points[c]-points[a]);double area=n.LengthSquared;
                if(!(area>1e-20)||double.IsInfinity(area))continue;
                n=n*(1/Math.Sqrt(area));var box=Box.Empty;int[] ids={a,b,c};
                for(int k=0;k<3;k++)
                {
                    int v=ids[k],l=ids[(k+1)%3],r=ids[(k+2)%3];box.Extend(points[v]);
                    var left=points[l]-points[v];var right=points[r]-points[v];
                    double angle=Math.Atan2(Vector3d.Cross(left,right).Length,Vector3d.Dot(left,right));
                    corners[welded[v]]=corners[welded[v]]+n*angle;
                    var key=Edge(v,l);edges.TryGetValue(key,out var old);edges[key]=old+n;
                }
                triangles.Add(new Triangle{Id=i/3,A=a,B=b,C=c,Box=box,Normal=n});
            }
            if(triangles.Count==0)throw new ArgumentException("No real-head triangles");
            tree=Build(triangles.ToArray());
        }
        private static Node Build(Triangle[] triangles)
        {
            var box=Box.Empty;foreach(var t in triangles){box.Extend(t.Box.Min);box.Extend(t.Box.Max);}
            if(triangles.Length<=8)return new Node{Box=box,Triangles=triangles};
            var size=box.Max-box.Min;int axis=size.x>=size.y&&size.x>=size.z?0:size.y>=size.z?1:2;
            Array.Sort(triangles,(a,b)=>{double ak=Axis(a.Box.Min,axis)+Axis(a.Box.Max,axis),bk=Axis(b.Box.Min,axis)+Axis(b.Box.Max,axis);int order=ak.CompareTo(bk);return order!=0?order:a.Id.CompareTo(b.Id);});
            int half=triangles.Length>>1;var left=new Triangle[half];var right=new Triangle[triangles.Length-half];
            Array.Copy(triangles,0,left,0,half);Array.Copy(triangles,half,right,0,right.Length);
            return new Node{Box=box,Left=Build(left),Right=Build(right)};
        }
        private static (Vector3d point,Vector3d bary) Closest(Vector3d p,Vector3d a,Vector3d b,Vector3d c)
        {
            var ab=b-a;var ac=c-a;var ap=p-a;double d1=Vector3d.Dot(ab,ap),d2=Vector3d.Dot(ac,ap);
            if(d1<=0&&d2<=0)return(a,new Vector3d(1,0,0));
            var bp=p-b;double d3=Vector3d.Dot(ab,bp),d4=Vector3d.Dot(ac,bp);
            if(d3>=0&&d4<=d3)return(b,new Vector3d(0,1,0));
            double vc=d1*d4-d3*d2;
            if(vc<=0&&d1>=0&&d3<=0){double w=d1/(d1-d3);return(a+ab*w,new Vector3d(1-w,w,0));}
            var cp=p-c;double d5=Vector3d.Dot(ab,cp),d6=Vector3d.Dot(ac,cp);
            if(d6>=0&&d5<=d6)return(c,new Vector3d(0,0,1));
            double vb=d5*d2-d1*d6;
            if(vb<=0&&d2>=0&&d6<=0){double w=d2/(d2-d6);return(a+ac*w,new Vector3d(1-w,0,w));}
            double va=d3*d6-d5*d4;
            if(va<=0&&d4-d3>=0&&d5-d6>=0){double w=(d4-d3)/(d4-d3+d5-d6);return(b+(c-b)*w,new Vector3d(0,1-w,w));}
            double denom=1/(va+vb+vc),v=vb*denom,w2=vc*denom;
            return(a+ab*v+ac*w2,new Vector3d(1-v-w2,v,w2));
        }
        public double Distance(Vector3d p)
        {
            double best=double.PositiveInfinity;Triangle hit=null;Vector3d point=default,bary=default;
            void Visit(Node node,double distance)
            {
                if(distance>best)return;
                if(node.Triangles!=null)
                {
                    foreach(var t in node.Triangles)
                    {
                        var q=Closest(p,points[t.A],points[t.B],points[t.C]);double d=(p-q.point).LengthSquared;
                        if(d<best||(d==best&&hit!=null&&t.Id<hit.Id)){hit=t;point=q.point;bary=q.bary;best=d;}
                    }return;
                }
                double left=node.Left.Box.Distance2(p),right=node.Right.Box.Distance2(p);
                if(left<=right){Visit(node.Left,left);Visit(node.Right,right);}else{Visit(node.Right,right);Visit(node.Left,left);}
            }
            Visit(tree,0);if(hit==null)throw new ArgumentException("No closest real-head feature");
            Vector3d normal=hit.Normal;int vertex=bary.x==1?0:bary.y==1?1:bary.z==1?2:-1;
            if(vertex>=0)normal=N(corners[welded[vertex==0?hit.A:vertex==1?hit.B:hit.C]]);
            else
            {
                int edge=bary.x==0?0:bary.y==0?1:bary.z==0?2:-1;
                if(edge>=0)normal=N(edges[edge==0?Edge(hit.B,hit.C):edge==1?Edge(hit.C,hit.A):Edge(hit.A,hit.B)]);
            }
            normal=normal*winding;
            return Math.Sqrt(best)*(Vector3d.Dot(p-point,normal)>=0?1:-1);
        }
        public bool IsNear(Vector3d p,double pad) => p.x>=tree.Box.Min.x-pad&&p.x<=tree.Box.Max.x+pad&&p.y>=tree.Box.Min.y-pad&&p.y<=tree.Box.Max.y+pad&&p.z>=tree.Box.Min.z-pad&&p.z<=tree.Box.Max.z+pad;
    }
}
