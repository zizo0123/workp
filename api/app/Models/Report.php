<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class Report extends Model {
    protected $fillable = ['user_id', 'offre_id', 'reason', 'details', 'status', 'handled_by'];
    public function reporter() { return $this->belongsTo(User::class, 'user_id'); }
    public function offre() { return $this->belongsTo(Offre::class); }
}
