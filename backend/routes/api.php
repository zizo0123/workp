<?php
use App\Http\Controllers\{AuthController, OffreController, CandidatureController};
use Illuminate\Support\Facades\Route;

Route::post('register', [AuthController::class, 'register']);
Route::post('login', [AuthController::class, 'login']);
Route::get('offres', [OffreController::class, 'index']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('logout', [AuthController::class, 'logout']);
    Route::post('offres', [OffreController::class, 'store']);
    Route::delete('offres/{offre}', [OffreController::class, 'destroy']);
    Route::post('offres/{offre}/candidatures', [CandidatureController::class, 'store']);
    Route::get('candidatures', [CandidatureController::class, 'index']);
    Route::patch('candidatures/{candidature}', [CandidatureController::class, 'update']);
    Route::get('candidatures/{candidature}/cv', [CandidatureController::class, 'cv']);
});
